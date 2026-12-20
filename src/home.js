// Public entry point. The web viewer never calls an adapter. The tutorial loads on demand.
const homeRepo='https://github.com/ShaileshSethi/SplitSecond';
const wordmark=()=>assets.mark.replace('role="img"','aria-hidden="true"')+'Splitsecond';
const sourceLink=`<a href="${homeRepo}" target="_blank" rel="noopener">GitHub <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13 13 3M4 3h9v9"/></svg></a>`;
function homeHeader(){
 return `<div class="brand">${wordmark()}</div>
 <nav aria-label="Explore Splitsecond">
  ${btn('how','How it works')}
  ${btn('go:agents','Connect agents')}
  ${sourceLink}
 </nav>
 <a class="enter" href="#dashboard">${icon('dashboard',18)} Dashboard</a>`;
}
on.how=()=>{
 $('how').focus({preventScroll:true});
 $('how').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
function homepage(){
 const steps=[
  ['plug','Connect your agents','Use local JavaScript or Python adapters for chat, email and voice.','Set up locally','go:agents'],
  ['sim','Reproduce a collision','Move one decision earlier and watch two agents act on the same claim.','Try the simulation','guide'],
  ['pass','Verify the fix','Compare both runs and check that a separate ₹800 replacement still goes through.','Compare results','testedFix']
 ];
 return `<div class="landing">
 <section class="intro" aria-labelledby="homeTitle">
  <div class="heroCopy">
   <div class="overline"><i></i>AI agent testing</div>
   <h1 id="homeTitle">Two agents.<br><span>One refund.</span></h1>
   <p>Chat issues store credit. Email refunds the same order. Splitsecond lets you reproduce the double payout and test a fix before your agents go live.</p>
   <div class="homeActions">
    <a href="#dashboard" class="enterApp">Open dashboard ${icon('arrow',20)}</a>
    <button data-do="guide">Try the demo</button>
    ${hasTutorial?`<button class="homeWatch" data-do="tutorial">${icon('play',16)} Watch tutorial <small>2:00</small></button>`:''}
   </div>
  </div>
  ${processor()}
 </section>
 <section class="howSection" aria-labelledby="how">
  <h2 id="how" tabindex="-1">How it works</h2>
  <div class="steps">${steps.map(([glyph,label,body,cta,act],i)=>`<article>
   <div class="stepMark">${icon(glyph,26)}<span>0${i+1}</span></div>
   <h3>${label}</h3><p>${body}</p>
   <button data-do="${act}">${cta} ${icon('arrow',16)}</button>
  </article>`).join('')}</div>
 </section>
 <footer class="homeFoot"><span>${icon('lock')} Local testing · No API keys required</span>${sourceLink}</footer>
 </div>`;
}
// Original vector illustration. The two independent paths meet at the shared claim.
function processor(){
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const chip='M 0 -108 Q 8 -108 17 -103 L 174 -16 Q 201 0 174 16 L 17 103 Q 0 112 -17 103 L -174 16 Q -201 0 -174 -16 L -17 -103 Q -8 -108 0 -108Z';
 const sides='M -187.5 0 Q -187.5 8 -174 16 L -17 103 Q 0 112 17 103 L 174 16 Q 187.5 8 187.5 0 V 25 Q 187.5 33 174 41 L 17 128 Q 0 137 -17 128 L -174 41 Q -187.5 33 -187.5 25Z';
 const wires=repeat(9,i=>{
  const dx=15*i,dy=8*i;
  return `<path d="M${dx-70} ${dy-8} l-152 84 h-${34+i*8} l-112 62"/>
   <circle cx="${dx-222}" cy="${dy+76}" r="1.8"/>`;
 });
 const led=repeat(22,i=>`<rect x="${i*6.4}" y="0" width="3" height="11" rx="1" fill="${i%6===0?'#e67124':'#080706'}"/>`);
 const logo=assets.mark.slice(assets.mark.indexOf('<g '),assets.mark.indexOf('</svg>')).replace('#ff812d','url(#fire)');
 const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="#ff781a" filter="url(#soft)"/><circle cx="${x}" cy="${y}" r="3.8" fill="#fff0ad" stroke="#ff8733" stroke-width="2"/>`;
 return `<div class="heroArt" aria-hidden="true">
 <svg viewBox="0 0 680 540" fill="none" xmlns="http://www.w3.org/2000/svg" class="circuit">
  <defs>
   <radialGradient id="heat"><stop stop-color="#ff7628" stop-opacity=".46"/><stop offset=".62" stop-color="#fc5916" stop-opacity=".1"/><stop offset="1" stop-color="#ff7526" stop-opacity="0"/></radialGradient>
   <linearGradient id="metal" x1="0" y1="0" x2=".82" y2="1"><stop stop-color="#474749"/><stop offset=".52" stop-color="#232426"/><stop offset="1" stop-color="#111214"/></linearGradient>
   <linearGradient id="edge"><stop stop-color="#54504e"/><stop offset=".1" stop-color="#1a1b1c"/><stop offset=".465" stop-color="#37312e"/><stop offset=".5" stop-color="#675040"/><stop offset=".55" stop-color="#201e1c"/><stop offset=".93" stop-color="#101010"/><stop offset="1" stop-color="#473324"/></linearGradient>
   <linearGradient id="fire" x2=".25" y2="1"><stop stop-color="#ffb246"/><stop offset=".6" stop-color="#ff7921"/><stop offset="1" stop-color="#ff5611"/></linearGradient>
   <linearGradient id="rim" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#fff" stop-opacity=".63"/><stop offset=".47" stop-color="#655e5b"/><stop offset="1" stop-color="#ed904e"/></linearGradient>
   <filter id="soft" x="-80%" y="-100%" width="260%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
   <pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#ffffff" opacity=".16"/></pattern>
   <pattern id="grid" width="84" height="46" patternUnits="userSpaceOnUse"><path d="M0 23 42 0 84 23 42 46Z" stroke="#838383" opacity=".18"/><circle cx="42" r="1.9" fill="#a59185" opacity=".52"/></pattern>
   <g id="traces" stroke="#916547" stroke-width=".9" opacity=".54">${wires}</g>
   <path id="lid" d="${chip}"/>
   <g id="layer"><path d="${sides}" fill="url(#edge)" stroke="#5a4638"/>
    <use href="#lid" fill="url(#metal)" stroke="url(#rim)" stroke-width="1.3"/>
    <g transform="matrix(1 .554 0 1 -164 28)">${led}</g><g transform="matrix(-1 .554 0 1 164 28)">${led}</g>
   </g>
   <g id="link"><path d="M105 113v40q0 8 9 13l136 75" stroke="#f57b30" stroke-width="6" opacity=".5" filter="url(#soft)"/>
   <path d="M105 113v40q0 8 9 13l136 75" stroke="#ff923d" stroke-width="1.8"/>
   <path class="pulse" d="M105 113v40q0 8 9 13l136 75" stroke="#fff2be" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="14 210"/>
   ${dot(105,133)}</g>
  </defs>
  <path d="M-100 -35h880v600h-880z" fill="url(#grid)"/>
  <ellipse cx="340" cy="294" rx="342" ry="234" fill="url(#heat)"/>
  <g transform="translate(340 286)">
   <use href="#traces"/><use href="#traces" transform="scale(-1 1)"/>
   <use href="#traces" transform="scale(1 -1)"/><use href="#traces" transform="scale(-1 -1)"/>
  </g>
  <use href="#link"/><use href="#link" transform="translate(680 0) scale(-1 1)"/>
  <path d="M340 377V453" stroke="#ff8733" stroke-width="2"/>${dot(340,432)}
  <g transform="translate(340 286)">
   <use href="#layer" transform="translate(0 13)"/>
   <use href="#lid" fill="#ff6c0a" filter="url(#soft)" stroke="#ff6122" stroke-width="16"/>
   <use href="#lid" fill="url(#fire)" stroke="#ffb15b" stroke-width="2"/>
   <use href="#layer" transform="translate(0 -35)"/>
   <use href="#lid" transform="translate(0 -46)" fill="#ff7e17" stroke="#ff6711" stroke-width="13" filter="url(#soft)"/>
   <use href="#lid" transform="translate(0 -46)" fill="#ffc15a" stroke="#ff9141" stroke-width="2"/>
   <g class="lift">
    <g transform="translate(0 -84)">
     <path d="${sides}" fill="url(#edge)" stroke="#946143"/>
     <use href="#lid" fill="url(#metal)" stroke="url(#rim)" stroke-width="1.7"/>
     <use href="#lid" fill="url(#grain)" transform="scale(.96)"/>
     <use href="#lid" transform="scale(.88)" stroke="#d7c3a6" stroke-opacity=".35"/>
     <use href="#lid" transform="scale(.83)" stroke="#0d0c0b" stroke-dasharray="2 4"/>
     <g transform="matrix(1.98 0 -.85 1.31 -36 -42)">
      <g filter="url(#soft)" opacity=".55">${logo}</g>
      <g stroke="#ffbd67" stroke-width=".45">${logo}</g>
     </g>
     <g transform="matrix(1 .554 0 1 -155 34)">${repeat(5,i=>`<rect x="${i*10}" y="0" width="6" height="4" fill="#ffac59"/>`)}</g>
    </g>
   </g>
  </g>
 </svg>
 <div class="agentTag tagLeft">${icon('chat',21)}Chat agent</div>
 <div class="agentTag tagRight">${icon('email',21)}Email agent</div>
 <div class="agentTag tagBottom">${icon('pass',20)}Duplicate blocked</div>
 </div>`;
}

// Keep real dashboard links shareable. Back and Forward preserve the in-memory run.
function syncHomeRoute(){
 if(location.hash==='#collision'){
  if($('modal').open)on.dismiss();
  if(!$('collisionGuide').open)on.guide();
  return;
 }
 if(!['','#dashboard'].includes(location.hash))return;
 if($('collisionGuide').open)on.exitGuide();
 if($('modal').open)on.dismiss();
 const home=location.hash==='';
 if(home!==(view==='home'))go(home?'home':'tests',true);
}
if(webViewer){
 window.addEventListener('popstate',syncHomeRoute);
 window.addEventListener('hashchange',syncHomeRoute);
}

if(webViewer)$('collisionGuide').addEventListener('close',()=>{
 if(location.hash==='#collision')history.replaceState(null,'',location.pathname+location.search+(view==='home'?'':'#dashboard'));
});
