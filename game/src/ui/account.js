import {button,el,icon,link,t} from './elements.js'

export const accountPages=['login','register','recover']
const example='saba@example.com'

// Preview only. The session lasts until refresh and never contains form data.
function enter(ctx) {
  ctx.previewUser=true
  location.hash='dashboard'
}

export function accountControl(ctx,page) {
  if(accountPages.includes(page)) return link('dashboard','link account-back',icon('back'),t('dashboard'))
  if(!ctx.previewUser) return link('login','primary sign-in',t('login'))
  const menu=el('details','account-menu')
  const trigger=el('summary','avatar','S',el('span','sr',t('profile')))
  const logout=button(t('logout'),()=>{
    ctx.previewUser=false
    ctx.cv=''
    ctx.cvFile=ctx.review=ctx.role=ctx.leetcode=ctx.friends=null
    location.hash='login'
  },'link')
  menu.append(trigger,el('div','account-list',el('strong','','Saba · '+t('demo')),
    el('small','',example),link('history','link',t('myProgress')),link('settings','link',t('settings')),logout))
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

function field(label,type,value) {
  const input=el('input')
  input.type=type
  input.required=true
  input.autocomplete='off'
  input.value=value
  input.id='account-'+type
  const caption=el('label','',t(label))
  caption.htmlFor=input.id
  const box=el('div','account-input row',input)
  if(type==='password') {
    input.minLength=8
    const toggle=button(t('showPassword'),()=>{
      const show=input.type==='password'
      input.type=show?'text':'password'
      toggle.textContent=t(show?'hidePassword':'showPassword')
    },'link')
    box.append(toggle)
  }
  return el('div','account-field',caption,box)
}

export function accountPage(ctx,page) {
  const signup=page==='register', reset=page==='recover'
  const art=el('div','account-art',ctx.land('home').canvas,
    el('div','account-caption',el('strong','',t('accountHeading')),el('p','',t('accountCaption'))))
  const form=el('form','account-form')
  form.autocomplete='off'
  form.append(el('div','row between wrap',el('h1','',t(page==='login'?'welcome':page)),
    el('small','tag',t('demo'))),el('p','',t(reset?'resetInfo':'demoInfo')))
  const back=link('login','link',icon('back'),t('backLogin'))
  {
    if(signup) form.append(field('fullName','text','Saba'))
    form.append(field('emailAddress','email',example))
    if(!reset) form.append(field('password','password','demo-only'))
    if(page==='login') form.append(link('recover','link forgot',t('forgot')))
    const submit=el('button','primary',t(reset?'resetButton':page),icon('arrow'))
    submit.type='submit'
    form.append(submit,reset?back:el('div','row wrap account-switch',
      t(signup?'alreadyMember':'newMember'),link(signup?'login':'register','link',t(signup?'login':'register'))))
    form.onsubmit=e=>{
      e.preventDefault()
      if(!reset) return enter(ctx)
      const done=el('p','reset-result',t('resetResult'))
      done.tabIndex=-1
      form.replaceChildren(el('h1','',t('resetTitle')),done,back)
      done.focus()
    }
  }
  return el('section','account-shell panel',art,form)
}
