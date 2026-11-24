// Firma el token de la videollamada.
//
// Quien puede entrar, con que permisos y hasta cuando NO se decide aca:
// lo decide video_autorizar() en la base, con la sesion de quien llama.
// Esta funcion solo firma lo que la base ya autorizo.
//
// Dos modos (2026-10-22, Néstor: "Jitsi autohospedado, no JaaS de 8x8"):
//
// 1. Jitsi PROPIO (el que va): si estan estos secretos, se usa este y nada mas.
//      JITSI_DOMINIO     meet.redmedica.app
//      JITSI_APP_ID      el JWT_APP_ID de docker-jitsi-meet (.env del VPS)
//      JITSI_APP_SECRET  el JWT_APP_SECRET de docker-jitsi-meet (se genera EN el VPS: openssl rand -hex 32)
//    Firma HS256 (token auth de Prosody). Ver supabase/functions/video-token/JITSI_VPS.md.
//
// 2. JaaS de 8x8 (el de antes; queda solo hasta que el VPS este listo):
//      JAAS_APP_ID       vpaas-magic-cookie-xxxxxxxx
//      JAAS_KID          vpaas-magic-cookie-xxxxxxxx/abc123
//      JAAS_PRIVATE_KEY  la clave privada RSA en PEM (sirve PKCS#1 o PKCS#8)
//
// La respuesta trae `script` (la URL de external_api.js): la app la carga tal cual, sin armarla.
// Las claves nunca salen de aca y nunca se guardan en la base.
// Desplegar (con verificacion de JWT, como siempre):
//   supabase functions deploy video-token --project-ref esdmwtxjvgmlnfszupuh --use-api

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const b64url = (data: ArrayBuffer | string) => {
  const bytes = typeof data === "string"
    ? new TextEncoder().encode(data)
    : new Uint8Array(data);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

// ssh-keygen entrega "BEGIN RSA PRIVATE KEY" (PKCS#1) y el navegador solo
// importa "BEGIN PRIVATE KEY" (PKCS#8). En vez de hacerte convertir a mano,
// se envuelve el PKCS#1 con la cabecera que le falta.
const unir = (partes: Uint8Array[]) => {
  const total = partes.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let i = 0;
  for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
};

const derLargo = (n: number) => {
  if (n < 0x80) return Uint8Array.of(n);
  const b: number[] = [];
  let x = n;
  while (x > 0) { b.unshift(x & 0xff); x >>= 8; }
  return Uint8Array.of(0x80 | b.length, ...b);
};

function pkcs1APkcs8(pkcs1: Uint8Array) {
  const version = Uint8Array.of(0x02, 0x01, 0x00);
  // SEQUENCE { OID 1.2.840.113549.1.1.1 (rsaEncryption), NULL }
  const algoritmo = Uint8Array.of(
    0x30, 0x0d,
    0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01,
    0x05, 0x00,
  );
  const octeto = unir([Uint8Array.of(0x04), derLargo(pkcs1.length), pkcs1]);
  const cuerpo = unir([version, algoritmo, octeto]);
  return unir([Uint8Array.of(0x30), derLargo(cuerpo.length), cuerpo]);
}

async function importarClave(pem: string) {
  // Si el secreto se pego con "\n" literales en vez de saltos de linea.
  const texto = pem.includes("\\n") ? pem.replace(/\\n/g, "\n") : pem;
  const esPkcs1 = /BEGIN RSA PRIVATE KEY/.test(texto);
  const cuerpo = texto
    .replace(/-----BEGIN [^-]+-----/, "")
    .replace(/-----END [^-]+-----/, "")
    .replace(/\s+/g, "");
  if (!cuerpo) throw new Error("La clave privada esta vacia o mal pegada.");
  let bin = Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0));
  if (esPkcs1) bin = pkcs1APkcs8(bin);
  return await crypto.subtle.importKey(
    "pkcs8",
    bin.buffer as ArrayBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function firmar(payload: unknown, kid: string, pem: string) {
  const header = { alg: "RS256", kid, typ: "JWT" };
  const sinFirma = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const clave = await importarClave(pem);
  const firma = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    clave,
    new TextEncoder().encode(sinFirma),
  );
  return `${sinFirma}.${b64url(firma)}`;
}

// Jitsi propio: HS256 con el secreto compartido de Prosody (mod_auth_token).
async function firmarHS256(payload: unknown, secreto: string) {
  const header = { alg: "HS256", typ: "JWT" };
  const sinFirma = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const clave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const firma = await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(sinFirma));
  return `${sinFirma}.${b64url(firma)}`;
}

const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return responder({ ok: false, error: "Metodo no permitido." }, 405);

  const propio = {
    dominio: Deno.env.get("JITSI_DOMINIO"),
    appId: Deno.env.get("JITSI_APP_ID"),
    secreto: Deno.env.get("JITSI_APP_SECRET"),
  };
  const usaPropio = !!(propio.dominio && propio.appId && propio.secreto);
  const appId = Deno.env.get("JAAS_APP_ID");
  const kid = Deno.env.get("JAAS_KID");
  const pem = Deno.env.get("JAAS_PRIVATE_KEY");
  if (!usaPropio && (!appId || !kid || !pem)) {
    return responder({ ok: false, error: "Falta configurar las credenciales de video." }, 500);
  }

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) {
    return responder({ ok: false, error: "Hace falta iniciar sesion." }, 401);
  }

  let cita: string | undefined;
  try {
    cita = (await req.json())?.cita_id;
  } catch {
    return responder({ ok: false, error: "Cuerpo invalido." }, 400);
  }
  if (!cita) return responder({ ok: false, error: "Falta la cita." }, 400);

  // Se usa la sesion de quien llama, no la llave de servicio: asi auth.uid()
  // dentro de video_autorizar es esta persona y no un superusuario.
  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: auth } } },
  );

  const { data, error } = await sb.rpc("video_autorizar", { p_appointment: cita });
  if (error) return responder({ ok: false, error: error.message }, 400);
  if (!data?.ok) return responder(data ?? { ok: false, error: "Sin permiso." }, 403);

  const ahora = Math.floor(Date.now() / 1000);
  const vence = Math.floor(new Date(data.vence).getTime() / 1000);

  const exp = Math.min(vence, ahora + 3 * 60 * 60);
  const usuario = {
    id: data.usuario_id,
    name: data.nombre,
    email: data.email ?? undefined,
    moderator: data.moderador ? "true" : "false",
  };
  // Nada de grabar ni transmitir: es una consulta medica.
  const features = {
    recording: false,
    livestreaming: false,
    transcription: false,
    "outbound-call": false,
  };

  let token: string;
  try {
    token = usaPropio
      ? await firmarHS256({
        aud: propio.appId,
        iss: propio.appId,
        sub: propio.dominio,
        room: data.sala,
        nbf: ahora - 10,
        exp,
        context: { user: usuario, features },
      }, propio.secreto!)
      : await firmar({
        aud: "jitsi",
        iss: "chat",
        sub: appId,
        room: data.sala,
        nbf: ahora - 10,
        exp,
        context: { user: usuario, features, room: { regex: false } },
      }, kid!, pem!);
  } catch (e) {
    console.error("No se pudo firmar el token:", e);
    return responder({
      ok: false,
      error: usaPropio
        ? "No se pudo firmar el permiso de video. Revisa el secreto JITSI_APP_SECRET."
        : "La clave privada de video no es valida. Revisa el secreto JAAS_PRIVATE_KEY.",
    }, 500);
  }

  // En JaaS la sala va con el prefijo del tenant y el script vive bajo ese prefijo; en el propio, no hay prefijo.
  const dominio = usaPropio ? propio.dominio! : "8x8.vc";
  const sala = usaPropio ? data.sala : `${appId}/${data.sala}`;
  const script = usaPropio
    ? `https://${dominio}/external_api.js`
    : `https://8x8.vc/${appId}/external_api.js`;

  return responder({
    ok: true,
    dominio,
    sala,
    script,
    titulo: data.titulo,
    token,
    nombre: data.nombre,
    rol: data.rol,
    moderador: data.moderador,
    vence: data.vence,
  });
});
