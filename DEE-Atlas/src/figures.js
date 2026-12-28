// Draw a schematic arbor with repeatable decorative branching, without recording data.
function neuronArt() {
  let seed = 93;
  function rand() {seed = seed * 16807 % 2147483647; return seed / 2147483647;}
  const pt = (x,y) => x.toFixed(1)+','+y.toFixed(1);
  const polar = (x,y,a,r) => [x+Math.cos(a)*r,y+Math.sin(a)*r];
  const lines = [], buds = [];
  function twig(x,y,angle,len,width,depth,color) {
    const a = angle + (rand()-.5)*.36;
    const [u,v] = polar(x,y,a,len);
    const [m,n] = polar(x,y,a+(rand()-.5)*.6,len*.42);
    const [p,q] = polar(u,v,a+Math.PI+(rand()-.5)*.47,len*.32);
    lines.push(`<path d="M${pt(x,y)} C${pt(m,n)} ${pt(p,q)} ${pt(u,v)}" stroke="${color}" stroke-width="${width.toFixed(1)}"/>`);
    if (depth>0) {
      const side = rand()>.5?1:-1;
      twig(u,v,a+side*(.08+rand()*.4),len*(.63+rand()*.32),width*.66,depth-1,color);
      twig(u,v,a-side*(.25+rand()*.75),len*(.5+rand()*.34),width*.5,depth-1,color);
      if(depth>2) twig(m,n,a-side*(.5+rand()*.7),len*.55,width*.33,depth-2,color);
    }
    if(rand()<.33) buds.push(`<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="${(.65+rand()*(depth?1.8:1)).toFixed(1)}" fill="${rand()>.76?'#d88045':color}"/>`);
  }
  const cx = 294, cy = 214;
  const angles = [-2.89,-2.31,-1.75,-1.08,-.55,.05,1.25,1.87,2.37,2.86];
  let body = '';
  angles.forEach((a,i) => {
    const [u,v] = polar(cx,cy,a,42+rand()*10);
    const [p,q] = polar(cx,cy,a-.32,26), [x,y] = polar(cx,cy,a+.32,24);
    body+=`M${pt(p,q)} Q${pt(...polar(cx,cy,a-.14,30))} ${pt(u,v)} Q${pt(...polar(cx,cy,a+.15,29))} ${pt(x,y)} L294 214Z`;
    twig(u,v,a,(Math.abs(Math.cos(a))>.72?56:33)*(1+rand()*.28),5.2,5,i%3===0?'#397c81':'#0f605f');
    twig(u,v,a+.63,21,2.2,3,'#278078');
  });
  const dots = Array.from({length:160},()=>`<circle cx="${(22+rand()*546).toFixed(1)}" cy="${(20+rand()*366).toFixed(1)}" r="${(.5+rand()*1.8).toFixed(1)}"/>`).join('');
  return `<figure class="neuron">
    <svg viewBox="0 0 600 424" role="img" aria-label="A nerve cell with branching dendrites, a central cell body and a long orange axon ending in fine terminals.">
    <defs><radialGradient id="soma"><stop stop-color="#6ec5ae"/><stop offset=".6" stop-color="#248974"/><stop offset="1" stop-color="#0b625d"/></radialGradient>
    <radialGradient id="pool"><stop stop-color="#cbe6d9" stop-opacity=".68"/><stop offset="1" stop-color="#cbe6d9" stop-opacity="0"/></radialGradient>
    <pattern id="micro" width="14" height="14" patternUnits="userSpaceOnUse"><circle fill="#22635d" opacity=".15" cx="2" cy="2" r=".7"/></pattern></defs>
    <ellipse cx="294" cy="211" rx="280" ry="210" fill="url(#pool)"/>
    <circle cx="295" cy="211" r="193" fill="url(#micro)"/>
    <g fill="none" stroke="#5f9994" opacity=".36"><circle cx="294" cy="214" r="162" stroke-dasharray="2 6"/><circle cx="294" cy="214" r="193"/><path d="M84 214h420M294 9v401" opacity=".3"/></g>
    <g fill="#308c7d" opacity=".28">${dots}</g>
    <g stroke-linecap="round" fill="none">${lines.join('')}</g>${buds.join('')}
    <path fill="#165f5e" d="${body}"/>
    <path fill="#bf6438" d="M301 244Q322 241 355 273C392 305 444 281 476 319Q506 343 547 326L547 330Q501 350 474 325C443 289 389 314 351 279Q323 257 305 259Z"/>
    <g stroke="#bc643b" stroke-linecap="round" fill="none" stroke-width="2.2"><path d="M526 335Q544 327 548 307L566 290M548 307L568 301M547 328L575 343M544 329L570 319L587 321M555 333L562 361M498 335Q518 348 509 366L494 379M509 366L522 385"/></g>
    <g fill="#c86332">${[[566,290],[568,301],[575,343],[587,321],[562,361],[494,379],[522,385]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')}</g>
    <g fill="none" stroke="#ebac69" stroke-width="13" stroke-linecap="round">
    <path d="M353 275q9 10 25 14M394 293l29 3M439 300q17 2 28 13M480 324q11 10 31 12"/></g>
    <path fill="url(#soma)" d="M245 200Q276 203 265 174Q286 192 283 165Q298 204 315 173Q308 201 337 187Q309 209 344 217Q308 221 334 263Q307 237 308 267Q296 240 280 259Q286 224 259 248Q277 219 244 226Q276 211 245 200"/>
    <circle cx="294" cy="214" r="17" fill="#d5e9bc" stroke="#ecf1ce" stroke-width="2"/><circle cx="292" cy="213" r="11" fill="#26576c"/><circle cx="296" cy="209" r="3.2" fill="#8cc9ad"/>
    <g class="labels"><path d="M173 123L129 77H31M315 202L379 132H526M433 300L405 368H351"/>
    <g><circle cx="173" cy="123" r="4"/><circle cx="315" cy="202" r="4"/><circle cx="433" cy="300" r="4"/></g>
    <text x="31" y="66">Dendrites</text><text x="420" y="122">Cell body</text><text x="351" y="388">Axon</text></g>
    </svg>
    <figcaption>Neuron anatomy · Conceptual illustration ${cite('neuron')}</figcaption></figure>`;
}

function channelArt() {
  return `<figure class="channel"><svg viewBox="0 0 470 332" role="img" aria-label="Potassium passes through the central pore. Sodium acts at the intracellular portion of the channel, away from the pore.">
    <defs><pattern id="lipid" width="17" height="64" patternUnits="userSpaceOnUse" y="96"><path d="M6 9v19m4-19v19M6 55V36m4 19V36" stroke="#88b3ae" stroke-width="2.5"/><circle cx="8" cy="7" r="6" fill="#75aaa4"/><circle cx="8" cy="57" r="6" fill="#75aaa4"/></pattern></defs>
    <rect x="6" y="96" width="458" height="64" fill="url(#lipid)"/>
    <g fill="#195b60" stroke="#1e7975" stroke-width="2"><path id="pore" d="M126 86Q164 56 218 93L211 121Q194 145 216 187L166 212L141 159Z"/><use href="#pore" transform="translate(470 0) scale(-1 1)"/></g>
    <g fill="#289789"><rect x="122" y="175" width="105" height="70" rx="26"/><rect x="243" y="175" width="105" height="70" rx="26"/></g>
    <path d="M235 49V178M228 60L235 47L242 60" stroke="#ad522d" stroke-width="3" fill="none"/>
    <g fill="#fecc81" stroke="#a74e28"><circle cx="235" cy="23" r="15"/><circle cx="235" cy="111" r="15"/><circle cx="235" cy="184" r="15"/></g>
    <g fill="#eefffd" stroke="#115459" stroke-width="2"><circle cx="171" cy="238" r="19"/><circle cx="301" cy="243" r="19"/></g>
    <g font-family="Arial,sans-serif" font-weight="bold" text-anchor="middle" fill="#163941" font-size="15">
    <text x="235" y="28">K+</text><text x="235" y="116">K+</text><text x="235" y="189">K+</text>
    <text x="171" y="243">Na+</text><text x="301" y="248">Na+</text>
    <text x="63" y="60">Outside</text><text x="49" y="206">Inside</text><text x="350" y="57">Potassium pore</text>
    <text x="235" y="295">Intracellular sodium sensing</text></g>
    <path d="M281 54L247 75" stroke="currentColor" fill="none"/></svg>
    <figcaption>KCNT1 · Conceptual channel section, not to scale ${cite('current structure')}</figcaption></figure>`;
}
