import {button,el,icon,link,t} from './elements.js'

export const accountPages=['login','register','recover','googlePreview']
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

function googleMark() {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  for(const [color,d] of [
    ['#4285f4','M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.8c2.3-2.1 3.6-5.1 3.6-8.8'],
    ['#34a853','M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-3a7.4 7.4 0 0 1-11-3.8h-4v3.1A12 12 0 0 0 12 24'],
    ['#fbbc05','M5.1 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z'],
    ['#ea4335','M12 4.7c1.8 0 3.4.6 4.7 1.8l3.5-3.4A11.8 11.8 0 0 0 12 0 12 12 0 0 0 1.1 6.6l4 3.1A7.2 7.2 0 0 1 12 4.7']
  ]) {
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('fill',color)
    path.setAttribute('d',d)
    svg.append(path)
  }
  return svg
}

export function accountPage(ctx,page) {
  const signup=page==='register', reset=page==='recover', google=page==='googlePreview'
  const art=el('div','account-art',ctx.land('home').canvas,
    el('div','account-caption',el('strong','',t('accountHeading')),el('p','',t('accountCaption'))))
  const form=el('form','account-form')
  form.autocomplete='off'
  form.append(el('div','row between wrap',el('h1','',t(page==='login'?'welcome':page)),
    el('small','tag',t('demo'))),el('p','',t(google?'googleInfo':reset?'resetInfo':'demoInfo')))
  const back=link('login','link',icon('back'),t('backLogin'))
  if(google) {
    form.append(el('div','row demo-user',el('span','avatar','S'),el('div','',el('strong','','Saba'),el('small','',example))),
      button(t('demoContinue'),()=>enter(ctx),'primary'),back)
  } else {
    if(!reset) {
      form.append(link('googlePreview','light google-button',googleMark(),t('googleContinue')),
        el('small','account-divider',t('emailInstead')))
    }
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
