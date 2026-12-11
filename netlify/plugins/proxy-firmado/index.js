// Plugin local de Netlify: si existe API_SIGNATURE_TOKEN, el proxy hacia el backend se declara aquí con
// "signed", y Netlify firma cada petición reenviada (cabecera X-Nf-Sign) con ese secreto. El backend la verifica
// con NETLIFY_SIGN_SECRET (el mismo valor). Las reglas firmadas no se pueden escribir en _redirects.
export const onPreBuild = ({ netlifyConfig }) => {
  const backend = (process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (!process.env.API_SIGNATURE_TOKEN || !backend) return;
  netlifyConfig.redirects.unshift(
    { from: '/api/*', to: `${backend}/api/:splat`, status: 200, force: true, signed: 'API_SIGNATURE_TOKEN' },
    { from: '/pago/*', to: `${backend}/pago/:splat`, status: 200, force: true, signed: 'API_SIGNATURE_TOKEN' },
  );
  netlifyConfig.redirects.push({ from: '/*', to: '/index.html', status: 200 });
  console.log(`✓ Proxy firmado: /api y /pago → ${backend}`);
};
