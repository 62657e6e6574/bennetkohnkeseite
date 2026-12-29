const proxy={'/listen/':{target:'https://medien.bennetkohnke.com',changeOrigin:true,
  rewrite:path=>path.slice('/listen'.length)}}
export default {server:{proxy},preview:{proxy}}
