export function step(p,r,meta) {
  if(!p) return 'First available';
  if(r.seq!==p.seq+1) return 'Gap';
  if(p.projection||r.projection) return 'Current / forecast';
  if(p.flag||r.flag||p.quality||r.quality) return 'Review';
  if(!['within_track','vintage_screen'].includes(meta.policy)) return 'Restricted';
  if(meta.note.includes('context') && (!p.context||p.context!==r.context)) return 'Context differs';
  return '';
}
