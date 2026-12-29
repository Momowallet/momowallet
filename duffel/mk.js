const fs=require('fs'),{ethers}=require('/home/claude/loader/node_modules/ethers'),O=require('/home/claude/loader/out.json');
const args=ethers.AbiCoder.defaultAbiCoder().encode(['address','address'],['0x000000006551c19487814612e58FE06813775758','0x41C8f39463A868d3A88af00cd0fe7102F30E44eC']);
const init='0x'+O.Duffel.bin+args.slice(2),salt=ethers.ZeroHash,D=ethers.getCreate2Address('0x4e59b44847b379578588920cA78FbF26c0B4956C',salt,ethers.keccak256(init));
const src=fs.readFileSync('/home/claude/loader/page.src.html','utf8');const logo=fs.readFileSync('/home/claude/loader/index.html','utf8').match(/<img src="(data:image\/webp;base64,[^"]+)"/)[1];
const css=src.match(/<style>\n([\s\S]*?)<\/style>/)[1];const app=fs.readFileSync('app.js','utf8').replace('@@DUFFEL@@',D).replace('@@DEPLOY@@',salt+init.slice(2));
const h=fs.readFileSync('page.html','utf8').replaceAll('@@LOGO@@',()=>logo).replace('@@CSS@@',()=>css).replace('@@APP@@',()=>app);fs.writeFileSync('index.html',h);
fs.writeFileSync('info.json',JSON.stringify({D,init}));console.log(D,h.length,require('crypto').createHash('sha256').update(h).digest('hex'))
