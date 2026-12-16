import {button,el,link,t} from './elements.js'
import {loadGoogle,signIn,signOut} from '../engine/cloud.js'

// Real "Sign in with Google" (Google Identity Services). CareerPilot never sees a password.
// Signing in saves streaks, climb history and settings on the CareerPilot server on this computer.
export const accountPages=['login']

export function accountControl(ctx,page) {
  if(page==='login' || !ctx.authClient) return null
  if(!ctx.user) return link('login','primary sign-in',t('login'))
  const menu=el('details','account-menu')
  const trigger=el('summary','avatar',ctx.user.name.slice(0,1).toUpperCase(),el('span','sr',t('profile')))
  const logout=button(t('logout'),async()=>{
    try {await signOut()}catch {/* the cookie is cleared anyway on the next visit */}
    window.google?.accounts?.id?.disableAutoSelect()
    ctx.user=null
    ctx.interview=null
    ctx.sampleInterview=null
    ctx.cvFile=ctx.review=ctx.role=ctx.leetcode=ctx.friends=null
    location.hash='dashboard'
    ctx.draw()
  },'link')
  menu.append(trigger,el('div','account-list',el('strong','',ctx.user.name),el('small','',ctx.user.email),
    el('small','synced',t('synced')),link('history','link',t('myProgress')),link('settings','link',t('settings')),logout))
  menu.onfocusout=e=>{if(!menu.contains(e.relatedTarget)) menu.open=false}
  menu.onkeydown=e=>{
    if(e.key==='Escape' && menu.open) {
      e.stopPropagation()
      menu.open=false
      trigger.focus()
    }
  }
  return menu
}

export function accountPage(ctx) {
  const art=el('div','account-art',ctx.land('home').canvas,
    el('div','account-caption',el('strong','',t('accountHeading')),el('p','',t('accountCaption'))))
  const status=el('p','cv-status')
  status.setAttribute('role','status')
  const slot=el('div','google-slot')
  const panel=el('div','account-form',el('h1','',t('welcome')),el('p','',t('signInInfo')),slot,
    el('small','privacy-note',t('signInPrivacy')),status,link('dashboard','link',t('later')))
  if(ctx.user) {
    location.hash='dashboard'
  } else if(!ctx.authClient) {
    status.textContent=t('signInOff')
  } else {
    loadGoogle().then(google=>{
      if(!ctx.current(slot)) return
      google.accounts.id.initialize({
        client_id:ctx.authClient,
        callback:async({credential})=>{
          status.className='cv-status'
          status.textContent=t('signingIn')
          try {
            ctx.user=await signIn(credential)
            await ctx.afterSignIn()
            location.hash='dashboard'
            ctx.draw()
          }catch(error) {
            status.className='cv-status warning'
            status.textContent=error.message && error.message!=='failed' ? error.message : t('signInFailed')
          }
        },
        ux_mode:'popup',
        context:'signin'
      })
      google.accounts.id.renderButton(slot,{
        type:'standard',theme:'outline',size:'large',shape:'pill',text:'signin_with',
        locale:document.documentElement.lang,width:300
      })
    }).catch(()=>{
      status.className='cv-status warning'
      status.textContent=t('signInNoGoogle')
    })
  }
  return el('section','account-shell panel',art,panel)
}
