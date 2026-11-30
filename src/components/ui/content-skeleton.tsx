export function ContentSkeleton({label, rows=3}: {label:string;rows?:number}) {
  return <div className="qd-content-skeleton" role="status" aria-label={label} aria-busy="true">
    {Array.from({length:rows},(_,i)=><div key={i} className="qd-skeleton-row" aria-hidden="true"><span/><div><i/><i/></div><b/></div>)}
  </div>;
}
