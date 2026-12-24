/* PDFWay floating AI assistant. Uses the existing Supabase Edge Function; no API key is exposed in the browser. */
(()=>{
 const config=window.PDFWAY_SUPABASE_CONFIG||{};
 const launcher=document.createElement('button');
 launcher.className='pdfway-ai-launcher';
 launcher.type='button';
 launcher.setAttribute('aria-label','Open PDFWay AI Assistant');
 launcher.innerHTML='<span class="pdfway-ai-orb" aria-hidden="true">✦</span><span>PDFWay AI Assistant<small>Ask me anything</small></span><span class="pdfway-ai-spark" aria-hidden="true">✦</span>';
 const panel=document.createElement('section');
 panel.className='pdfway-ai-window';
 panel.setAttribute('aria-label','PDFWay AI chat');
 panel.hidden=true;
 panel.innerHTML='<header class="pdfway-ai-head"><span class="pdfway-ai-orb" aria-hidden="true">✦</span><span><strong>PDFWay AI Assistant</strong><small>Here to help with PDFs and more</small></span><button type="button" aria-label="Close assistant">×</button></header><div class="pdfway-ai-chat" role="log" aria-live="polite"><div class="pdfway-ai-message bot">Hi! I’m your PDFWay assistant. Ask me about PDF tools, documents, study topics, or anything you need help understanding.</div></div><div class="pdfway-ai-suggestions"><button type="button" data-q="How do I merge two PDF files?">Merge PDFs</button><button type="button" data-q="How can I compress a PDF?">Compress PDF</button><button type="button" data-q="What can PDFWay do?">Explore PDFWay</button></div><div class="pdfway-ai-status" role="status">AI assistant is ready.</div><form class="pdfway-ai-form"><input type="text" maxlength="1200" placeholder="Type your question…" aria-label="Your question" required><button type="submit">Send</button></form>';
 document.body.append(launcher,panel);
 const chat=panel.querySelector('.pdfway-ai-chat'),status=panel.querySelector('.pdfway-ai-status'),form=panel.querySelector('form'),input=form.querySelector('input'),send=form.querySelector('button');
 const add=(text,who='bot')=>{const el=document.createElement('div');el.className='pdfway-ai-message '+who;el.textContent=text;chat.append(el);chat.scrollTop=chat.scrollHeight;return el;};
 launcher.addEventListener('click',()=>{panel.hidden=false;launcher.hidden=true;input.focus();});
 let activeRequest=null,requestId=0;
 function cancelAssistantRequest(message='Request cancelled.'){requestId++;if(activeRequest){activeRequest.abort();activeRequest=null;}send.disabled=false;status.textContent=message;}
 panel.querySelector('.pdfway-ai-head button').addEventListener('click',()=>{cancelAssistantRequest('Assistant closed. Request cancelled.');panel.hidden=true;launcher.hidden=false;launcher.focus();});
 window.addEventListener('pdfway-document-changed',()=>cancelAssistantRequest('PDF changed. Previous request cancelled.'));
 panel.querySelectorAll('[data-q]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.q;input.focus();}));
 async function getPdfText(){
  const file=window.pdfwayCurrentFile;
  if(!file||file.type!=='application/pdf')return '';
  if(!window.pdfjsLib)return '';
  const loading=pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())});
  let pdf;
  try{pdf=await loading.promise;let text='';for(let i=1;i<=Math.min(pdf.numPages,20);i++){const page=await pdf.getPage(i);const c=await page.getTextContent();text+=c.items.map(x=>x.str).join(' ')+'\n';page.cleanup?.();}return text.slice(0,24000);}
  finally{if(pdf){try{await pdf.destroy();}catch(_){}}else{try{await loading.destroy();}catch(_){}}}
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();const q=input.value.trim();if(!q)return;
  if(!config.url||!config.publishableKey){add('The AI service is not connected yet. The site owner needs to configure Supabase and the Gemini secret.');status.textContent='Setup required';return;}
  cancelAssistantRequest('Starting a new request…');
  const controller=new AbortController(),id=++requestId,fileAtStart=window.pdfwayCurrentFile;activeRequest=controller;
  const isCurrent=()=>id===requestId&&!controller.signal.aborted&&fileAtStart===window.pdfwayCurrentFile;
  add(q,'user');input.value='';send.disabled=true;status.textContent='Thinking…';
  try{
   let documentText='';
   if(fileAtStart&&/\b(this pdf|this document|opened pdf|current pdf|summari[sz]e (it|this)|explain (it|this))\b/i.test(q)){
    try{documentText=await getPdfText();}catch(err){if(controller.signal.aborted)throw err;documentText='';}
   }
   if(!isCurrent())throw new DOMException('Request cancelled.','AbortError');
   const response=await fetch(config.url.replace(/\/$/,'')+'/functions/v1/pdf-assistant',{
    method:'POST',headers:{'Content-Type':'application/json','apikey':config.publishableKey,'Authorization':'Bearer '+config.publishableKey},
    body:JSON.stringify({question:q,documentText}),signal:controller.signal
   });
   const data=await response.json();
   if(!isCurrent())return;
   if(!response.ok)throw new Error(data.error||'AI request failed. Please try again.');
   add(data.answer||'I could not prepare an answer. Please try again.');
   status.textContent=documentText?'Answered with the open PDF as context.':'Answered by PDFWay AI.';
  }catch(err){if(err.name!=='AbortError'&&isCurrent()){add(err.message||'Could not connect to the AI service.');status.textContent='Connection issue';}}
  finally{if(id===requestId){activeRequest=null;send.disabled=false;input.focus();}}
 });;
})();
