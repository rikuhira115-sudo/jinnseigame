// Build a single portable HTML file without modifying the source files.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const out = path.resolve(process.argv[2]||'LIFE.html');
if (!out.endsWith('.html') || fs.existsSync(out) && fs.realpathSync(out)===fs.realpathSync(path.join(__dirname,'index.html'))) {
  throw Error('出力先には index.html 以外の HTML ファイルを指定してください。');
}
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>');
fs.writeFileSync(out,html);
console.log(out);
