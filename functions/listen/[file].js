// Safari needs same-origin audio for a working Web Audio gain stage.
export function onRequest({request,params}){
  const {file}=params
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
  if(!/^[^/\\]+\.(wav|mp3|mp4)$/i.test(file))return new Response(null,{status:404})
  const headers=new Headers()
  for(const name of ['Range','If-Range','If-None-Match','If-Modified-Since']){
    const value=request.headers.get(name)
    if(value)headers.set(name,value)
  }
  return fetch('https://medien.bennetkohnke.com/'+encodeURIComponent(file),{
    method:request.method,headers,redirect:'error'
  })
}
