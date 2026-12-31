import { element as el } from './dom.js'
import { control, glyph } from './gallery-ui.js'
import { creatorPanel } from './gallery-creator.js'

const modes = [
  ['mix','galleryMix','star'],
  ['featured','cmfeatured','gem'],
  ['week','cmweek','pulse'],
  ['month','cmmonth','trophy'],
  ['latest','galleryNew','clock'],
  ['history','cmhistory','calendar'],
]
const periodLabel=month=>month.replace('-','·')
export const isOneScreen = mode => ['mix','featured','latest'].includes(mode)
export const isBoard = mode => modes.some(([key])=>key===mode)

export function boards({c,t,menu,syncMenu,closeMenu},{visit,goBack,changeOrder}) {
  const bar=el('div','gal-toolbar')
  const tabs=el('div','gal-tabs')
  const rules=el('div','gal-rules')
  const note=el('p','gal-rule')
  const back=control('cm-return',c('return'),'left',goBack)
  const creator = creatorPanel(c, changeOrder)
  back.title = c('return')
  back.setAttribute('aria-label', c('return'))
  const caption=el('div','cm-caption')
  const select=el('select','gal-month')
  select.setAttribute('aria-label',c('period'))
  const buttons=new Map()
  const refresh=control('gal-shuffle','',null,()=>visit(selected,true))
  let selected='mix',period='',months=[]
  const descriptions = new Map()
  function describe(mode, config) {
    const fallback = mode === 'mix' || mode === 'latest' ? '' : c('rule' + mode[0].toUpperCase() + mode.slice(1))
    const text = config?.text ?? fallback
    note.textContent = text.replaceAll('{pool}', config?.pool || c('poolAll')).replaceAll('{rank}', config?.rank || 20)
    note.hidden = !text
    rules.hidden = !text && mode !== 'history'
  }
  const go=(mode,month='',focus='')=>{
    if(mode==='history' && month)period=month
    visit(mode,false,focus)
  }
  select.onchange=()=>go('history',select.value)
  for(const [key,title,icon] of modes) {
    const button=control('',t(title),icon,()=>{if(key!==selected)go(key)})
    button.dataset.mode=key
    buttons.set(key,button)
    tabs.append(button)
  }
  rules.append(select,note)
  menu(select)
  bar.append(back,tabs,caption,creator.root,refresh)
  function begin(mode, author, order){
    closeMenu()
    selected=mode
    const show=isBoard(mode)
    const profile = mode === 'author'
    bar.classList.toggle('cm-author-bar', profile)
    creator.begin(profile ? author : null, order)
    back.hidden = show
    caption.hidden = show || profile
    tabs.hidden=!show
    rules.hidden=!show
    refresh.hidden=!show
    refresh.disabled=true
    if (show) {
      const shuffle = isOneScreen(mode)
      const label = shuffle ? t('galleryShuffle') : c('refresh')
      refresh.title = label
      refresh.setAttribute('aria-label', label)
      refresh.replaceChildren(glyph(shuffle ? 'shuffle' : 'refresh'), el('span', '', label))
    }
    select.hidden=mode!=='history'
    syncMenu(select)
    if(!show)caption.textContent=c(mode)
    else describe(mode, descriptions.get(mode))
    for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(mode===key))
    buttons.get('history').hidden=!months.length
    const current=buttons.get(mode)
    if(current)tabs.scrollLeft=Math.max(0,current.offsetLeft-(tabs.clientWidth-current.offsetWidth)/2)
  }
  function update(data){
    if(isBoard(selected)){
      descriptions.set(selected, data.board)
      describe(selected, data.board)
      months=data.months||[]
      period=data.period||(months.includes(period)?period:months[0])||''
      buttons.get('history').hidden=!months.length
      select.replaceChildren(...months.map(value=>new Option(periodLabel(value),value)))
      select.value=period
      select.hidden=selected!=='history'||!months.length
      syncMenu(select)
    }
    if (data.author) creator.render(data.author)
    if (data.skin) {
      const id = el('strong', '', data.skin.player)
      caption.replaceChildren(id, el('span', '', c('skin') + ' · ' + data.skin.posts))
    }
  }
  function labels(item,picture) {
    if (item.rank) {
      const rank = el('span', 'cm-rank', '#' + item.rank)
      rank.dataset.position = item.rank
      rank.setAttribute('aria-label', c('rank').replace('{n}', item.rank))
      picture.append(rank)
    }
    const badges=el('div','cm-badges')
    if (item.featured && !item.official)
      badges.append(control('cm-badge', c('featured'), null, () => go('featured', '', item.token)))
    if(item.archive){
      const stamp=control('cm-badge cm-past',periodLabel(item.archive),null,()=>go('history',item.archive,item.token))
      stamp.title=c('history')+' · '+periodLabel(item.archive)
      stamp.setAttribute('aria-label',stamp.title)
      badges.append(stamp)
    }
    if (item.official === true) badges.append(el('span', 'cm-badge cm-official', c('officialBadge')))
    if(badges.childElementCount)picture.append(badges)
  }
  function translate() {
    back.title=c('return')
    back.setAttribute('aria-label',back.title)
    back.querySelector('span').textContent=back.title
    select.setAttribute('aria-label',c('period'))
    for(const [key,title] of modes)buttons.get(key).querySelector('span').textContent=t(title)
    creator.translate()
  }
  return {bar,rules,begin,update,translate,labels,go,adjust:creator.adjust,finish:()=>{refresh.disabled=false},month:()=>period}
}
