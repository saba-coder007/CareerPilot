import cfg from '../config/theme.json' with {type:'json'}
const rows=[
  '......xxxxxx....',
  '.....xryyyorx...',
  '....xrorrrrrox..',
  '....xrrrrrrrrxx.',
  '....xxxxxxxxxxx.',
  '.....xbccxwcxx..',
  '.....xfffxffx...',
  '..xxxxffffffx...',
  '.xbyyxxrrrrxx...',
  '.xbccxoororx..xx',
  '.xbcbxrrorrxxxf.',
  '.xbcbxrpprrffxx.',
  '.xbcbxppprrxx.x.',
  '..xxxxxyyyx...x.',
  '....xbbbbbx...x.',
  '....xbxxbbx...x.',
  '...xxbx.xbxx..x.',
  '...xxxx.xxxx..x.'
]
export function climber(ctx,x,y,size,step) {
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.scale(size,size)
  rows.forEach((row,i)=>[...row].forEach((c,j)=>{
    if(c==='.') return
    ctx.fillStyle=cfg.scene.player[c]
    const foot=i>13 && j<13 && (j<8?step>0:step<0)
    ctx.fillRect(j-8,i-rows.length-(foot?1:0),1,1)
  }))
  ctx.restore()
}
