const fs = require('fs');

function patchFile(filePath, isStatic) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  const idx = content.indexOf('group-hover/logo');
  if (idx === -1) return;
  
  // Find start and end of BrandWordmark JSX children
  const startIdx = content.lastIndexOf('(0,r.jsx)("span"', idx) !== -1 
    ? content.lastIndexOf('(0,r.jsx)("span"', idx) 
    : content.lastIndexOf('s.jsx("span"', idx);
    
  const endIdx = content.indexOf('children:"ram"})]})', idx) + 'children:"ram"})]})'.length;
  
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const oldCode = content.substring(startIdx, endIdx);
    console.log('Old code found in', filePath);
    
    const isRJsx = oldCode.startsWith('(0,r.');
    const jsx = isRJsx ? '(0,r.jsx)' : 's.jsx';
    const jsxs = isRJsx ? '(0,r.jsxs)' : '(0,s.jsxs)';
    const cnFunc = isRJsx ? '(0,a.cn)' : '(0,n.cn)';
    const sizeVar = isRJsx ? 'l[n]' : 'o[t]';
    
    const newCode = `${jsxs}("span",{className:${cnFunc}("inline-flex items-baseline bg-gradient-to-r from-emerald-500 via-green-500 to-teal-400 bg-clip-text text-transparent transition-transform duration-300 group-hover/logo:-translate-y-px"),children:[${jsx}("span",{className:${cnFunc}("inline-block font-bold",${sizeVar}),children:"R"}),${jsx}("span",{children:"auma"})]}),${jsxs}("span",{className:${cnFunc}("inline-flex items-baseline text-foreground transition-transform duration-300 group-hover/logo:translate-x-px"),children:[${jsx}("span",{className:${cnFunc}("inline-block font-bold",${sizeVar}),children:"G"}),${jsx}("span",{children:"ram"})]})`;
    
    content = content.substring(0, startIdx) + newCode + content.substring(endIdx);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Successfully patched', filePath);
  }
}

patchFile('/app/.next/static/chunks/app/[lng]/layout-80faf71a9aeda80a.js', true);
patchFile('/app/.next/server/chunks/1905.js', false);
