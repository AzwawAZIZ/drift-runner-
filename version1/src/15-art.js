const artImages = new Map();
function artURL(name) {
  return EMBEDDED_ART[name] || 'art/' + name + '.webp';
}
function getArt(name) {
  if (!artImages.has(name)) {
    const image = new Image();
    image.src = artURL(name);
    artImages.set(name, image);
  }
  const image = artImages.get(name);
  return image.complete && image.naturalWidth ? image : null;
}
function outfitFilter(id, outfit) {
  if (id === 'ash' && outfit === 'frost') return 'hue-rotate(157deg) saturate(.85) brightness(1.14)';
  if (id === 'ash' && outfit === 'ember') return 'hue-rotate(-19deg) saturate(1.7) brightness(1.1)';
  if (id === 'nova' && outfit === 'acid') return 'hue-rotate(145deg) saturate(1.4)';
  return 'none';
}
function paintRunnerSprite(o) {
  const img = getArt('crew-' + (o.charId || (o.isGuard ? 'iron' : 'ash')));
  if (!img) return false;
  const c = PRJ.ctx, rel = o.z - G.p.z, foot = pr(o.x, o.y, rel);
  if (!foot) return true;
  const size = foot.s * (o.scale || 1), stride = Math.sin(o.phase);
  const sprint = o.pose === 'run', sliding = o.pose === 'roll';
  const airborne = o.pose === 'jump' || o.pose === 'glide';
  const frame = sliding ? 3 : airborne || o.board ? 2 : Math.abs(stride) > .67 ? 0 : 1;
  const mirror = sprint && stride < 0 ? -1 : 1;
  const height = 2.43 * size, cell = img.naturalWidth / 4;
  const width = height * cell / img.naturalHeight;
  const floor = pr(o.x, o.surface || .01, rel);
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  if (floor && !o.portrait) {
    c.save();
    c.globalAlpha *= .41 * clamp(1 - (o.y - (o.surface || 0)) / 7, .14, 1);
    c.fillStyle = '#111225';
    c.beginPath(); c.ellipse(floor.x, floor.y, size * .5, size * .12, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.translate(foot.x, foot.y - (sprint ? .035 * size * stride * stride : 0));
  c.rotate((o.tilt || 0) * .28 + (o.stumble ? .06 * Math.sin(o.phase * 2) : 0));
  if (o.board) {
    c.save();
    c.rotate(-.16);
    c.fillStyle = o.board.col[1]; c.shadowColor = o.board.col[1]; c.shadowBlur = size * .12;
    c.beginPath(); c.ellipse(0, -size * .04, size * .79, size * .14, 0, 0, 2 * Math.PI); c.fill();
    c.shadowBlur=0; c.fillStyle=o.board.col[0];
    c.beginPath(); c.ellipse(0, -size * .09, size * .70, size * .1, 0, 0, 2 * Math.PI); c.fill(); c.restore();
  }
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = Math.min(12,size * .13); }
  const filter = o.isGuard ? 'sepia(.4) saturate(1.6)' : outfitFilter(o.charId, o.outfit);
  if (filter !== 'none') c.filter = filter;
  c.scale(mirror,1);
  c.drawImage(img,frame*cell,0,cell,img.naturalHeight,-width/2,-height-(o.board ? .08*size : 0),width,height);
  c.restore();
  return true;
}
function paintPanorama() {
  const img = getArt('world-' + G.dest.id);
  if (!img) return false;
  const c=G.ctx, w=G.W, h=PRJ.HOR+12;
  const scale=Math.max((w+30)/img.naturalWidth, (h+12)/img.naturalHeight);
  const width=img.naturalWidth*scale, height=img.naturalHeight*scale;
  c.drawImage(img, (w-width)/2 - PRJ.camX*4, (h-height)*(w>G.H?.08:.46)-5, width, height);
  const haze=c.createLinearGradient(0,h*.74,0,h);
  haze.addColorStop(0,rgba(G.dest.pal.fog,0)); haze.addColorStop(1,rgba(G.dest.pal.fog,.7));
  c.fillStyle=haze; c.fillRect(-10,h*.74,w+20,h*.28);
  return true;
}
function paintSpire(x,h,rel,col,accent) {
  const c=G.ctx;
  function face(points,colour) {
    const projected=points.map(v=>pr(x+v[0],v[1]*h,rel+v[2]));
    if(projected.some(v=>!v)) return;
    c.fillStyle=colour; c.beginPath();
    projected.forEach((v,i)=> i ? c.lineTo(v.x,v.y) : c.moveTo(v.x,v.y)); c.closePath(); c.fill();
  }
  face([[-1.3,0,0],[-.65,.78,0],[0,1.08,0],[0,0,-.8]],shade(col,-.3));
  face([[0,0,-.8],[0,1.08,0],[.65,.78,0],[1.3,0,0]],shade(col,.13));
  face([[-.13,.53,-.85],[0,.66,-.85],[.13,.53,-.85],[0,.49,-.85]],accent);
  face([[-1.2,.06,-.2],[1.2,.06,-.2],[1.09,.1,-.2],[-1.09,.1,-.2]],shade(col,.26));
}
let stoneTile = null;
function paintStoneGround() {
  const img = getArt('basalte');
  if (!img) return;
  if (!stoneTile) {
    stoneTile = document.createElement('canvas');
    stoneTile.width=1536; stoneTile.height=192;
    const tc=stoneTile.getContext('2d');
    for(let i=0;i<8;i++) tc.drawImage(img,i*192,0,192,192);
  }
  const c=G.ctx;
  c.save();
  // Near strips are narrower in world space so the texture stays in perspective.
  for(let z=150; z > -FB+2; ) {
    const next=Math.max(-FB+2,z-(z+FB)*.035);
    const a=pr(-32,0,z), b=pr(-32,0,next);
    const mid=pr(-32,0,(z+next)*.5);
    const offset=((G.p.z+z)%8+8)%8;
    c.globalAlpha=.58*(1-clamp((z-35)/135,0,.9));
    const sy=Math.min(190,Math.floor((8-offset)*24));
    const sw=64*mid.s;
    if(b.y>0 && a.y<G.H) c.drawImage(stoneTile,0,sy,1536,Math.max(1,Math.min(192-sy,(z-next)*24)),mid.x,Math.floor(a.y),sw,Math.ceil(b.y)-Math.floor(a.y)+1);
    z=next;
  }
  c.restore();
}
function paintProp(name,x,y,width,height,rel) {
  const art=getArt(name), base=pr(x,y,rel);
  if(!art || !base) return false;
  G.ctx.drawImage(art,base.x-width*base.s/2,base.y-height*base.s,width*base.s,height*base.s);
  return true;
}
