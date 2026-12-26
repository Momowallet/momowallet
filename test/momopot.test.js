// MomoPot: stakes for two-player games. Every way a stake can enter, lock and leave.
const ganache = require('ganache'), { ethers } = require('ethers'), O = require('../out/momopot.json');
(async () => {
  const g = ganache.provider({ logging: { quiet: true }, chain: { chainId: 4663 }, wallet: { totalAccounts: 5, defaultBalance: 100 } });
  const p = new ethers.BrowserProvider(g); p.pollingInterval = 20; p.estimateGas = async () => 6000000n;
  const [owner, host, guest, stranger] = await Promise.all([0, 1, 2, 3].map(i => p.getSigner(i)));
  let pass = 0, fail = 0;
  const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m) };
  const W = async t => (await t).wait();
  const dep = async (n, s, ...a) => { const c = await new ethers.ContractFactory(O[n].abi, O[n].bin, s).deploy(...a); await c.waitForDeployment(); return c };
  const now = async () => (await p.getBlock('latest')).timestamp;
  const skip = async s => { await p.send('evm_increaseTime', [s]); await p.send('evm_mine', []) };
  const errs = new ethers.Interface(O.MomoPot.abi);
  const reverts = async (call, name, m) => {
    try { await call; ok(false, m + ' (did not revert)') } catch (e) {
      const seen = new Set(); let got = '';
      (function walk(o) { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string' && /^0x[0-9a-f]{8}/.test(v)) { try { got ||= errs.parseError(v)?.name || '' } catch {} } else walk(v) } })(e);
      ok(got === name, `${m}${got === name ? '' : ' => got ' + (got || e.message)}`);
    }
  };

  const ref = ethers.Wallet.createRandom(), coin = await dep('MockToken', owner), nft = await dep('MockNFT', owner), multi = await dep('Mock1155', owner);
  const [C, N, M] = await Promise.all([coin, nft, multi].map(x => x.getAddress()));
  const pot = await dep('MomoPot', owner, ref.address, [C]), P = await pot.getAddress();
  const h = host.address, u = guest.address, Z = ethers.ZeroAddress, HOST = 1, GUEST = 2, VOID = 3;
  for (let i = 1; i <= 12; i++) await W(nft.mint(i % 2 ? h : u, i));
  for (const s of [host, guest]) { await W(nft.connect(s).setApprovalForAll(P, true)); await W(multi.connect(s).setApprovalForAll(P, true)); await W(coin.transfer(s.address, 1000n)); await W(coin.connect(s).approve(P, 1000n)) }
  await W(multi.mint(h, 7, 5));
  const N1 = id => ({ token: N, id, amount: 0 }), eth = v => ({ token: Z, id: 0, amount: v }), usd = v => ({ token: C, id: 0, amount: v });
  const sign = async (t, r, key = ref) => key.signingKey.sign(await pot.resultDigest(t, (await pot.tableOf(t)).host, (await pot.tableOf(t)).guest, r)).serialized;
  const start = async (a, b, va = 0n, vb = 0n) => { await W(pot.connect(host).openTable(a, { value: va })); const t = await pot.tableCount(); await W(pot.connect(guest).makeOffer(t, b, (await now()) + 600, { value: vb })); await W(pot.connect(host).acceptOffer(await pot.offerCount())); return t };

  // before a game starts, everything can be taken back
  await W(pot.connect(host).openTable([N1(1), { token: M, id: 7, amount: 2 }]));
  ok(await nft.ownerOf(1) === P && await multi.balanceOf(P, 7) === 2n, 'host stake is held');
  await reverts(pot.connect(stranger).cancelTable.staticCall(1), 'NotYours', 'a stranger cannot cancel a table');
  await W(pot.connect(host).cancelTable(1));
  ok(await nft.ownerOf(1) === h && await multi.balanceOf(h, 7) === 5n, 'cancel returns the whole stake');
  await reverts(pot.connect(host).openTable.staticCall([eth(100n)], { value: 99n }), 'BadStake', 'ETH stake must match what was sent');
  await reverts(pot.connect(host).openTable.staticCall([]), 'BadStake', 'empty stake refused');

  // a normal game
  let t = await start([N1(1), eth(1000n)], [N1(2), usd(400n)], 1000n);
  await reverts(pot.connect(host).cancelTable.staticCall(t), 'WrongState', 'host cannot cancel a live game');
  await reverts(pot.connect(guest).withdrawOffer.staticCall(await pot.offerCount()), 'WrongState', 'guest cannot pull out of a live game');
  await reverts(pot.connect(host).withdraw.staticCall([(await pot.tableOf(t)).hostLots[0]], h), 'WrongState', 'locked stake cannot be withdrawn');
  await reverts(pot.settle.staticCall(t, HOST, await sign(t, HOST, ethers.Wallet.createRandom())), 'BadSignature', 'only the referee can sign a result');
  await reverts(pot.settle.staticCall(t, GUEST, await sign(t, HOST)), 'BadSignature', 'a signature is only good for the result it names');
  await reverts(pot.connect(host).rescue.staticCall(t), 'TooEarly', 'no rescue before 3 days');
  const sig = await sign(t, GUEST);
  await W(pot.connect(guest).settleAndClaim(t, GUEST, sig));
  ok(await nft.ownerOf(1) === u && await nft.ownerOf(2) === u && await coin.balanceOf(u) === 1000n && await p.getBalance(P) === 0n, 'winner receives both stakes');
  await reverts(pot.settle.staticCall(t, GUEST, sig), 'WrongState', 'a result cannot be used twice');

  // signature from one table cannot settle another
  t = await start([N1(3)], [N1(4)]);
  await reverts(pot.settle.staticCall(t, GUEST, sig), 'BadSignature', 'a result from another table is refused');
  await W(pot.connect(host).concede(t)); await W(pot.connect(guest).claim(t));
  ok(await nft.ownerOf(3) === u && await nft.ownerOf(4) === u, 'conceding gives the other player the pot');

  // both agree to call it off
  t = await start([N1(5)], [N1(6)]);
  await W(pot.connect(host).agreeVoid(t)); ok((await pot.tableOf(t)).state === 2n, 'one player cannot call it off alone');
  await W(pot.connect(guest).agreeVoid(t)); await W(pot.connect(host).claim(t)); await W(pot.connect(guest).claim(t));
  ok(await nft.ownerOf(5) === h && await nft.ownerOf(6) === u, 'void returns each stake to its owner');

  // referee goes silent, and pausing never traps a stake
  t = await start([N1(7)], [N1(8)]);
  await W(pot.setPaused(true));
  await reverts(pot.connect(host).openTable.staticCall([N1(9)]), 'IsPaused', 'paused: no new tables');
  await skip(3 * 86400 + 1);
  await W(pot.connect(stranger).rescue(t)); await W(pot.connect(host).claim(t)); await W(pot.connect(guest).claim(t));
  ok(await nft.ownerOf(7) === h && await nft.ownerOf(8) === u, 'after 3 days anyone can undo it, even while paused');
  await W(pot.setPaused(false));

  // expired offer
  await W(pot.connect(host).openTable([N1(9)])); t = await pot.tableCount();
  await W(pot.connect(guest).makeOffer(t, [N1(10)], (await now()) + 60)); await skip(120);
  await reverts(pot.connect(host).acceptOffer.staticCall(await pot.offerCount()), 'Expired', 'expired offer cannot be accepted');
  await W(pot.connect(guest).withdrawOffer(await pot.offerCount())); ok(await nft.ownerOf(10) === u, 'guest takes an expired offer back');

  // sending in directly
  await reverts(nft.connect(host)['safeTransferFrom(address,address,uint256)'].staticCall(h, P, 11), 'Unsolicited', 'NFT without the tag is refused');
  await W(nft.connect(host)['safeTransferFrom(address,address,uint256,bytes)'](h, P, 11, ethers.toUtf8Bytes('MOMO')));
  const lot = await pot.lotCount(); await reverts(pot.connect(guest).withdraw.staticCall([lot], u), 'NotYours', 'someone else cannot take it');
  await W(pot.connect(host).withdraw([lot], h)); ok(await nft.ownerOf(11) === h, 'tagged NFT can be taken back');

  // admin limits
  for (const [n, a] of [['setReferee', [h]], ['setPaused', [true]], ['setCoin', [C, false]]]) { let bad = false; try { await pot.connect(host)[n].staticCall(...a) } catch { bad = true } ok(bad, `${n} is owner only`) }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
