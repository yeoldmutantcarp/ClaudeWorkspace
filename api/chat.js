export default async function handler(req,res){
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:{message:"Method not allowed"}})}
 const body=typeof req.body==="string"?JSON.parse(req.body):req.body;
 const apiKey=typeof body?.apiKey==="string"?body.apiKey.trim():"";
 const request=body?.request;
 if(!apiKey||!request||typeof request.model!=="string")return res.status(400).json({error:{message:"Missing API key or model request"}});
 try{
  const upstream=await fetch("https://ai-gateway.vercel.sh/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":apiKey,"anthropic-version":"2023-06-01"},body:JSON.stringify(request)});
  res.statusCode=upstream.status;
  res.setHeader("content-type",upstream.headers.get("content-type")||"application/json");
  res.setHeader("cache-control","no-store");
  if(!upstream.body)return res.end(await upstream.text());
  for await(const chunk of upstream.body){if(res.destroyed)break;if(!res.write(Buffer.from(chunk)))await new Promise(resolve=>res.once("drain",resolve))}
  if(!res.destroyed)res.end();
 }catch(e){if(!res.headersSent)return res.status(502).json({error:{message:"Could not reach Vercel AI Gateway: "+(e?.message||"upstream error")}});res.end()}
}