// Added to each standalone reader by atlas_examples.py.
((project) => {
  'use strict';
  const {key, source, units} = project;
  const rust = 'rust/src/lib.rs', binding = 'rust/bindings/src/lib.rs';
  const language = {python:'Python', r:'R', rust:'Rust', native:'Python + Rust'};
  if (!project.r) delete language.r;
  const html = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const options = items => items.map(([id,label])=>`<option value="${html(id)}">${html(label)}</option>`).join('');
  function calculation(id) {
    const name = units.find(u=>u[0]===id)?.[2];
    if (!name) return null;
    for (const file of [rust,...(project.additional||[]).filter(p=>p.endsWith('.rs'))]) {
      const text = source[file];
      const start = text.search(new RegExp('fn '+name+'[<(]'));
      if (start<0) continue;
      const end = text.indexOf('\n}',start);
      if (end>=0) return {file, name, text:text.slice(text.lastIndexOf('\n',start)+1,end+2)};
    }
    return null;
  }
  const styles = `
    :host{display:block;min-width:0;grid-column:1/-1;margin:1.2rem 0;color:#143c39;text-align:left;font:normal 16px/1.55 system-ui,sans-serif;letter-spacing:0}
    *{box-sizing:border-box}section{overflow:hidden;border:1px solid #a8beb7;border-radius:12px;background:#fffefa}
    .top,.body{padding:clamp(14px,2.4vw,24px)}.top{padding-bottom:0}h3{font:normal 1.5rem/1.2 Georgia,serif;margin:0 0 .6rem;color:#123f3a}
    .eyebrow{font-size:.69rem;letter-spacing:.15em;text-transform:uppercase;color:#556561;font-weight:700;margin-bottom:.55rem}
    p{font-size:.92rem;margin:.6rem 0;max-width:76ch}button,select,summary{font:inherit;cursor:pointer;color:inherit}
    button,select{background:white;border:1px solid #8ba79f;border-radius:7px;padding:8px 12px;font-size:.88rem;min-height:42px;max-width:100%}
    .tabs a{color:inherit;text-decoration:none;border-radius:7px;background:white;border:1px solid #8ba79f;padding:8px 12px;font-size:.88rem;min-height:42px;text-align:center}
    button:hover,.tabs a:hover{background:#e7f0ec}button[aria-pressed=true],a[aria-current=page]{color:white;background:#16564e;border-color:#16564e}
    :focus-visible{outline:3px solid #c65d1a;outline-offset:2px}
    .row{display:flex;flex-wrap:wrap;align-items:center;gap:7px}.tabs{margin-top:1rem}
    .body{padding-top:1rem}.file{font:600 .77rem/1.5 ui-monospace,monospace;overflow-wrap:anywhere;color:#38645e}
    .tools{justify-content:space-between;padding:8px 0}.tools button{padding:5px 10px;min-height:36px;font-size:.82rem}
    .body code{font:.85rem/1.6 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere}
    pre{position:relative;padding:14px 16px;overflow:auto;margin:0;background:#112d30;color:#e7f7eb;border-radius:8px;max-height:22rem;white-space:pre;tab-size:4}
    mark{background:#ffe6a6;color:#182c2a;border-radius:3px}
    pre.run{color:#143c39;background:#edf4ef;white-space:pre-wrap;max-height:none;border:1px solid #cbdad1}
    summary{padding:.7rem 0;font-weight:600;font-size:.91rem}
    details{border-top:1px solid #cbdad1;margin:.7rem 0 0}details pre{margin:.45rem 0}select{width:100%;text-overflow:ellipsis}
    .status{font-size:.85rem;color:#385e58;overflow-wrap:anywhere}.meaning{overflow-wrap:anywhere}.source{margin-top:.5rem}::slotted(*){margin-top:.5rem;max-width:100%}
    [hidden]{display:none!important}
    @media(max-width:510px){.tabs :is(button,a){flex:1 0 40%}pre{padding:12px}.body code{font-size:.78rem}.tools{gap:.5rem}button{min-height:44px}}
    @media print{section{overflow:visible}pre{max-height:none;white-space:pre-wrap;color:#143c39;background:white}mark{font-weight:bold}button,.tabs,select,slot,.status{display:none}}
  `;
  class ExampleCode extends HTMLElement {
    connectedCallback(){
      if(this.shadowRoot)return;
      const root=this.attachShadow({mode:'open'});
      const $=s=>root.querySelector(s);
      let unit=units.find(u=>u[0]===this.getAttribute('exercise'));
      const fixed=!!unit;
      const calculationId=this.getAttribute('calculation');
      unit=unit||units[0];
      const route=this.getAttribute('route');
      const suffix={python:'py',r:'R',native:'native',rust:'rust'};
      let mode=this.getAttribute('initial')||'rust';
      root.innerHTML=`<style>${styles}</style><section aria-label="Reproduce the calculation">
        <div class="top"><div class="eyebrow">Run locally</div>
        <h3>Compare the code</h3>
        ${fixed?'':`<select aria-label="Choose a calculation">${options(units.map(u=>[u[0],u[0]+' · '+u[1]]))}</select>`}
        <p class="answer"></p>
        <div class="row tabs" role="group" aria-label="Language">${Object.entries(language).map(([k,v])=>route?
          `<a href="#${html(route)}/${suffix[k]}" data-mode="${k}">${v}</a>`:
          `<button type="button" data-mode="${k}">${v}</button>`).join('')}</div></div>
        <div class="body">
          <div class="file">Terminal command</div>
          <div class="row tools"><code class="command"></code><button type="button" data-copy="command">Copy command</button></div>
          <p class="meaning"></p>
          <details class="setup"><summary>Setup and working directory</summary><div></div></details>
          <div class="source">
            <select aria-label="Source file or excerpt"></select>
            <div class="row tools"><span class="file"></span><div class="row">
              <button type="button" data-copy="code">Copy code</button>
              <button type="button" class="save">Save file</button></div></div>
            <pre tabindex="0" aria-label="Example source"><code class="code"></code></pre>
          </div>
          <div class="status" role="status"></div><slot></slot>
        </div></section>`;
      const choose=$('.source select');
      const fullName=()=>choose.value==='excerpt'?calculation(unit[0]).file:choose.value;
      function showCode(){
        const file=fullName(), partial=choose.value==='excerpt';
        $('.source .file').textContent=file+(partial?' · excerpt':'');
        const fn=calculation(unit[0]);
        const text=partial?fn.text:source[file];
        const block=$('.source pre');
        $('.code').textContent=text;
        $('.save').textContent=partial?'Save full file':'Save file';
        block.scrollTop=0;
        block.scrollLeft=0;
        // Locate the selected function even when several exercises share a program.
        if(fn&&!partial&&(file==='python_rust.py'||file===binding)){
          const token=file===binding?'fn '+fn.name:'.'+fn.name;
          const offset=text.indexOf(token);
          if(offset>=0){
            const start=offset+token.length-fn.name.length;
            const mark=document.createElement('mark');
            mark.textContent=fn.name;
            $('.code').replaceChildren(text.slice(0,start),mark,text.slice(start+fn.name.length));
            block.scrollTop=mark.offsetTop-72;
            block.scrollLeft=Math.max(0,mark.offsetLeft-Math.min(100,block.clientWidth/4));
          }
        }
        $('.status').textContent='';
      }
      function render(){
        const [id,title,,answer]=unit;
        const settings={...project,...project.overrides?.[id]};
        if(mode==='r'&&!settings.r)mode='rust';
        const fn=calculation(id);
        const native=mode==='native', standalone=mode==='rust';
        const original=(settings[mode]||'').replace('{id}',id);
        const args=settings[mode+'Args']??(settings.selectOriginal?id:'');
        const target=calculationId||id;
        const cmd=standalone?`cargo run --locked --manifest-path rust/Cargo.toml -- ${target}`:
          native?`python3 -B python_rust.py ${target}`:(mode==='r'?'Rscript --vanilla ':'python3 -B ')+original+(args?' '+args:'');
        $('.answer').textContent=target===id?answer||title:`${target} · ${title}. The Rust commands select this calculation. Python and R print the full ${id} exercise.`;
        root.querySelectorAll('[data-mode]').forEach(b=>{
          b.hidden=b.dataset.mode==='r'&&!settings.r;
          const active=b.dataset.mode===mode;
          if(route)b.setAttribute('aria-current',active?'page':'false');
          else b.setAttribute('aria-pressed',String(active));
        });
        $('.command').textContent=cmd;
        $('.meaning').textContent=settings[mode+'Note']||(standalone?'Rust reads the tables and computes the result. No Python or R runtime is required.':
          native?`Python reads the inputs and calls ${fn?'reviews_'+key+'.'+fn.name:'reviews_'+key}. Choose the Python binding to see how the highlighted call passes data into Rust. Choose the calculation to see the math.`:
          'Run this independent reference script and find the matching result in its output.');
        const prep=standalone?'Install stable Rust with Cargo. The first build can download dependencies.':
          native?'Install Rust and Python 3.10 or later. In a fresh terminal, use a virtual environment. Build the extension once and rebuild after editing Rust.':
          (mode==='r'?(settings.rSetup||'Use base R.'): (settings.pythonSetup||'Use Python 3.10 or later.'));
        $('.setup div').innerHTML=`<p>Extract the complete examples ZIP. Open a terminal in ${project.nested?'the <code>examples/</code> directory':'the extracted directory beside <code>README.md</code>'}. ${html(prep)}</p>
          ${native?'<pre class="run" tabindex="0"><code>python3 -m venv .venv\nsource .venv/bin/activate\npython3 -m pip install maturin==1.10.2\ncd rust/bindings\nmaturin develop --release --locked\ncd ../..</code></pre><p>Commands use a macOS or Linux shell. See the README for Windows setup.</p>':''}
          <p>The browser shows source code. Run the command above on your computer with the complete project.</p>`;
        const files=standalone||native?[
          ...(native?[['python_rust.py','Python calling Rust'],[binding,'Python binding · '+(fn?.name||key)]]:[]),
          ...(fn?[['excerpt',fn.name+' · Rust calculation']]:[]),
          [rust,'Rust library'],['rust/src/main.rs','Standalone Rust program'],...(!native?[[binding,'Python bindings']]:[]),
          ...(project.additional||[]).filter(p=>p.endsWith('.rs')).map(p=>[p,p])
        ]:[[original,original],...(project.additional||[]).filter(p=>p.endsWith(mode==='r'?'.R':'.py')).map(p=>[p,p])];
        choose.innerHTML=options(files);
        choose.hidden=files.length===1;
        showCode();
      }
      if(!fixed)$('.top select').onchange=e=>{unit=units.find(u=>u[0]===e.target.value);render();};
      choose.onchange=showCode;
      root.querySelectorAll('button[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render();});
      root.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
        const node=$('.'+b.dataset.copy);
        try {await navigator.clipboard.writeText(node.textContent);$('.status').textContent='Copied.';}
        catch {
          const range=document.createRange();range.selectNodeContents(node);
          const selection=root.getSelection?.()||window.getSelection();
          selection.removeAllRanges();selection.addRange(range);
          $('.status').textContent='Text selected. Use your device’s copy command.';
        }
      });
      $('.save').onclick=()=>{
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([source[fullName()]],{type:'text/plain;charset=utf-8'}));
        a.download=fullName().split('/').pop();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      };
      render();
    }
  }
  customElements.define('example-code',ExampleCode);
})(/*EXAMPLE_DATA*/);
