import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  DEFAULT_SSE_KEEP_ALIVE_MS,
  McpServer,
  PerRequestHTTPServerTransport,
  ResourceTemplate,
  Server,
  armSseKeepAlive,
  bearerAuthChallengeResponse,
  buildOAuthProtectedResourceMetadata,
  completable,
  createScopeChallengeResponse,
  findScopeChallenge,
  getOAuthProtectedResourceMetadataUrl,
  installModernOnlyHandlers,
  isCompletable,
  oauthMetadataResponse,
  requireBearerAuth,
  requireScopes,
  scopeChallengeResourceMetadataUrl,
  seedClientIdentityFromEnvelope,
  serverIdentityOf,
  verifyBearerToken
} from "../chunks/chunk-L5BYRAGH.mjs";
import "../chunks/chunk-AMA47LM6.mjs";
import "../chunks/chunk-NG26MNO5.mjs";
import "../chunks/chunk-346PS5DN.mjs";
import "../chunks/chunk-NPEENEK3.mjs";
import "../chunks/chunk-NEK57LPC.mjs";
import "../chunks/chunk-FDWJYGHZ.mjs";
import "../chunks/chunk-ZKEMBEZ6.mjs";
import "../chunks/chunk-ELJSZFXH.mjs";
import "../chunks/chunk-JC6HOKBZ.mjs";
import "../chunks/chunk-J4VG7PYO.mjs";
import "../chunks/chunk-G2KDDH2F.mjs";
import "../chunks/chunk-ZQD3M7AQ.mjs";
import "../chunks/chunk-32XG6YOB.mjs";
import "../chunks/chunk-7TBWDVSJ.mjs";
import "../chunks/chunk-P526X5UY.mjs";
import "../chunks/chunk-FPQJIRB4.mjs";
import "../chunks/chunk-QBTP4YS3.mjs";
import "../chunks/chunk-ADHHPTS2.mjs";
import "../chunks/chunk-5KDVYIQD.mjs";
import "../chunks/chunk-SMY23I25.mjs";
import "../chunks/chunk-VPBTNKWI.mjs";
import "../chunks/chunk-GFVDRD5E.mjs";
import "../chunks/chunk-RPSBA3JA.mjs";
import "../chunks/chunk-6JBXUPUG.mjs";
import "../chunks/chunk-552YTTOA.mjs";
import "../chunks/chunk-HIO2I6UG.mjs";
import "../chunks/chunk-JZ3TCIAL.mjs";
import "../chunks/chunk-HGKBCJW7.mjs";
import "../chunks/chunk-5BFVEKEG.mjs";
import "../chunks/chunk-M35AU67L.mjs";
import "../chunks/chunk-FRT7SHYN.mjs";
import "../chunks/chunk-3QPTVNBC.mjs";
import "../chunks/chunk-PZOF5BXH.mjs";
import "../chunks/chunk-STOHEPKV.mjs";
import "../chunks/chunk-2YKBJCF4.mjs";
import "../chunks/chunk-NB7JECQR.mjs";
import "../chunks/chunk-I5H5WSRN.mjs";
import "../chunks/chunk-KGXR7VUA.mjs";
import "../chunks/chunk-EZBH4EYT.mjs";
import "../chunks/chunk-KRWWV7ZG.mjs";
import "../chunks/chunk-PI43N77V.mjs";
import "../chunks/chunk-6WOOJLFA.mjs";
import "../chunks/chunk-O44BPRYR.mjs";
import "../chunks/chunk-GKDERQJV.mjs";
import "../chunks/chunk-PDRRKVOO.mjs";
import "../chunks/chunk-WPY6L3SH.mjs";
import "../chunks/chunk-VGU5BUHF.mjs";
import "../chunks/chunk-EP5XAC6L.mjs";
import "../chunks/chunk-EKGVYEZI.mjs";
import "../chunks/chunk-LIST4ZU6.mjs";
import "../chunks/chunk-5LADUDUK.mjs";
import "../chunks/chunk-DKHCNQYF.mjs";
import "../chunks/chunk-3VXSXXDO.mjs";
import "../chunks/chunk-DTBP2DYY.mjs";
import "../chunks/chunk-2T2SHGPF.mjs";
import "../chunks/chunk-MSP53B6X.mjs";
import "../chunks/chunk-WN3VJRSV.mjs";
import "../chunks/chunk-EEN4N5A5.mjs";
import "../chunks/chunk-IBE5YCPV.mjs";
import "../chunks/chunk-TMLIPYU3.mjs";
import "../chunks/chunk-X5NXX47P.mjs";
import "../chunks/chunk-LS3VGYAT.mjs";
import "../chunks/chunk-2DDVI24K.mjs";
import "../chunks/chunk-MIIET635.mjs";
import "../chunks/chunk-ABQMQUR3.mjs";
import "../chunks/chunk-5JZNZDCR.mjs";
import "../chunks/chunk-BLSYQW7J.mjs";
import "../chunks/chunk-OO7Q3C6T.mjs";
import "../chunks/chunk-K4SL3W6Z.mjs";
import "../chunks/chunk-3O53IGC2.mjs";
import "../chunks/chunk-WSOQQHYX.mjs";
import "../chunks/chunk-45CG3SBX.mjs";
import "../chunks/chunk-XEIPYSGD.mjs";
import "../chunks/chunk-VGOJZP7H.mjs";
import "../chunks/chunk-MMFAK4D5.mjs";
import "../chunks/chunk-CKLMTPIC.mjs";
import "../chunks/chunk-4DL6WTHA.mjs";
import "../chunks/chunk-4CWDQUS3.mjs";
import "../chunks/chunk-FE5JI2SP.mjs";
import "../chunks/chunk-3UE4HJAL.mjs";
import "../chunks/chunk-FGNGUPGS.mjs";
import "../chunks/chunk-56IDNXQD.mjs";
import "../chunks/chunk-GSNN64IQ.mjs";
import "../chunks/chunk-6MOHUS57.mjs";
import "../chunks/chunk-ZDDN2PRN.mjs";
import "../chunks/chunk-LQQ23PW2.mjs";
import "../chunks/chunk-BC47QCCV.mjs";
import "../chunks/chunk-PCTZTWX3.mjs";
import "../chunks/chunk-JVWBCJQ4.mjs";
import "../chunks/chunk-TIXDVQON.mjs";
import "../chunks/chunk-3RQ5BNQX.mjs";
import "../chunks/chunk-WTL4UFRE.mjs";
import "../chunks/chunk-24JAADP6.mjs";
import "../chunks/chunk-62UWJK3J.mjs";
import "../chunks/chunk-L3RMBWCG.mjs";
import "../chunks/chunk-2LYW7FNI.mjs";
import "../chunks/chunk-ECZY56AE.mjs";
import "../chunks/chunk-QJZ3H3LR.mjs";
import "../chunks/chunk-FB2O27EF.mjs";
import "../chunks/chunk-XQCLNEYH.mjs";
import "../chunks/chunk-3TSTINR5.mjs";
import "../chunks/chunk-AW5JZRRY.mjs";
import "../chunks/chunk-6XMGBWXI.mjs";
import "../chunks/chunk-ZFL4LBI2.mjs";
import "../chunks/chunk-MROLDOL3.mjs";
export {
  PerRequestHTTPServerTransport as _,
  seedClientIdentityFromEnvelope as a,
  completable as b,
  findScopeChallenge as c,
  buildOAuthProtectedResourceMetadata as d,
  getOAuthProtectedResourceMetadataUrl as f,
  verifyBearerToken as g,
  requireBearerAuth as h,
  installModernOnlyHandlers as i,
  requireScopes as l,
  bearerAuthChallengeResponse as m,
  ResourceTemplate as n,
  serverIdentityOf as o,
  oauthMetadataResponse as p,
  Server as r,
  createScopeChallengeResponse as s,
  McpServer as t,
  scopeChallengeResourceMetadataUrl as u,
  DEFAULT_SSE_KEEP_ALIVE_MS as v,
  isCompletable as x,
  armSseKeepAlive as y
};
