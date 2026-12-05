(function(){'use strict';
const cfg=window.PDFWAY_SUPABASE_CONFIG||{};let client=null;
const status=()=>document.getElementById('authStatus');
const say=m=>{const e=status();if(e)e.textContent=m;};
const emit=s=>window.dispatchEvent(new CustomEvent('pdfway-auth-state',{detail:{user:s?.user||null}}));
function configured(){return !!(cfg.url&&cfg.publishableKey&&window.supabase?.createClient);}
if(configured()){try{client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}catch(e){console.error('Supabase init failed',e);}}
async function refreshSession(){if(!client){emit(null);return null;}const {data,error}=await client.auth.getSession();if(error){say(error.message);return null;}emit(data.session);return data.session;}
document.addEventListener('DOMContentLoaded',()=>{
const form=document.getElementById('accountForm'),email=document.getElementById('accountEmail'),otp=document.getElementById('accountOtp'),group=document.getElementById('otpVerifyGroup'),send=document.getElementById('sendOtpBtn'),verify=document.getElementById('verifyOtpBtn'),google=document.getElementById('googleBtn');
const signOut=document.getElementById('signOutBtn');
if(signOut)signOut.addEventListener('click',async()=>{if(!client){say('Authentication is not configured yet.');return;}signOut.disabled=true;say('Signing out…');try{const {error}=await client.auth.signOut();if(error)throw error;emit(null);say('You have signed out.');}catch(err){say(err.message||'Sign-out failed.');}finally{signOut.disabled=false;}});
if(!form||!email||!send||!verify||!google)return;
if(!client)say('Authentication setup required: add Supabase Project URL and Publishable Key in supabase-config.js.');
form.addEventListener('submit',async e=>{e.preventDefault();if(!client){say('Supabase is not configured yet.');return;}send.disabled=true;say('Sending email code…');try{const {error}=await client.auth.signInWithOtp({email:email.value.trim(),options:{shouldCreateUser:true}});if(error)throw error;group.hidden=false;otp.required=true;otp.focus();say('Code sent. Check your email and enter the 6-digit code.');}catch(err){say(err.message||'Could not send code.');}finally{send.disabled=false;}});
verify.addEventListener('click',async()=>{if(!client)return say('Supabase is not configured.');if(!/^[0-9]{6}$/.test(otp.value.trim()))return say('Enter the 6-digit email code.');verify.disabled=true;say('Verifying…');try{const {data,error}=await client.auth.verifyOtp({email:email.value.trim(),token:otp.value.trim(),type:'email'});if(error)throw error;emit(data.session);say('Signed in successfully.');document.getElementById('modal')?.classList.remove('show');}catch(err){say(err.message||'Verification failed.');}finally{verify.disabled=false;}});
google.addEventListener('click',async()=>{if(!client)return say('Configure Supabase and enable Google under Authentication → Providers.');google.disabled=true;say('Starting Google sign-in…');try{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.href.split('#')[0]}});if(error)throw error;}catch(err){say(err.message||'Google sign-in failed.');google.disabled=false;}});
if(client){client.auth.onAuthStateChange((_event,session)=>emit(session));refreshSession();}
});
window.pdfwayAuth={get configured(){return configured();},refreshSession,signOut:async()=>{if(!client)return {error:new Error('Supabase not configured')};const result=await client.auth.signOut();if(!result.error)emit(null);return result;}};
})();