// Runs Packing.planRemaining off the main thread. The page passes the exact script URLs
// it loaded (same cache-busting versions). Workers have no localStorage, so the page
// sends the layout caches with each job and stores what comes back.
const store=new Map(),q=new URLSearchParams(location.search);
self.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{store.set(k,String(v))},removeItem:k=>{store.delete(k)}};
importScripts(q.get('printBatch'),q.get('packing'));
self.onmessage=e=>{
 const {id,input,cache}=e.data;
 for(const [k,v] of Object.entries(cache||{}))if(typeof v==='string')store.set(k,v);
 try{const plan=Packing.planRemaining(input);self.postMessage({id,plan,cache:Object.fromEntries(store)})}
 catch(err){self.postMessage({id,error:String(err?.message||err)})}
};
