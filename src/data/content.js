// Contenido del sitio, tomado de las publicaciones de @campopetrichor. Edita textos aquí.
export const OFERTA = [
  {
    id: 'hortalizas',
    titulo: 'Hortalizas y canastas',
    texto: 'Canasta Tierra & Viña: lo que da el huerto cada semana, cosechado en su mejor momento y llevado a tu casa.',
    detalle: 'Canasta $34.000 con despacho · con vino $44.000',
    img: '/fotos/canasta.webp',
    interes: 'canasta',
    tienda: true,
  },
  {
    id: 'vino',
    titulo: 'Cabernet Sauvignon',
    texto: 'Viña boutique, 100 % Cabernet Sauvignon de parras de más de 30 años. Gran Reserva 2024 y 2025: mismas parras, aromas distintos.',
    detalle: 'Caja de 6 botellas con despacho (2 de 2024 y 4 de 2025)',
    img: '/fotos/vino.webp',
    interes: 'vino',
    tienda: true,
  },
  {
    id: 'experiencia',
    titulo: 'Cosecha y Vino',
    texto: 'Vida de campo, cosecha con tus propias manos y cata de vino guiada por sommelier. Cupos limitados.',
    detalle: 'Adultos $10.000 · 3 a 17 años $6.000 · 0 a 3 gratis',
    img: '/fotos/invernadero.webp',
    interes: 'cosecha-y-vino',
  },
  {
    id: 'colegios',
    titulo: 'Salidas de colegio',
    texto: 'Visitas para colegios: aprender en terreno cómo se cultiva sin pesticidas y cómo se cuida un suelo vivo.',
    detalle: 'Consulta fechas disponibles',
    img: '/fotos/almacigos.webp',
    interes: 'colegio',
  },
];

export const PRINCIPIOS = [
  { n: '01', t: 'Sin arar', d: 'No volteamos la tierra: el suelo conserva su estructura y su vida.' },
  { n: '02', t: 'Sin tractor', d: 'Trabajo a escala humana, con las manos y con alegría.' },
  { n: '03', t: 'Sin pesticidas', d: 'Nada de químicos de síntesis sobre lo que llega a tu mesa.' },
  { n: '04', t: 'Sin fertilizantes sintéticos', d: 'Huerto orgánico, regenerativo y biointensivo: el compost alimenta el suelo.' },
];

export const INTERESES = [
  { v: 'cosecha-y-vino', l: 'Experiencia Cosecha y Vino' },
  { v: 'canasta', l: 'Canasta de hortalizas' },
  { v: 'vino', l: 'Caja de vino' },
  { v: 'colegio', l: 'Salida de colegio' },
  { v: 'otro', l: 'Otra consulta' },
];

// Fotos reales tomadas del Instagram @campopetrichor.
export const GALERIA = [
  { src: '/fotos/huerto-musica.webp', alt: 'Trabajo con música entre las camas del huerto' },
  { src: '/fotos/bodega.webp', alt: 'En la bodega de Campo Petrichor' },
  { src: '/fotos/vinedo.webp', alt: 'Caminando entre las parras al atardecer' },
  { src: '/fotos/almacigos.webp', alt: 'Lechugas creciendo con riego por goteo' },
  { src: '/fotos/guitarra-huerto.webp', alt: 'Guitarra en el huerto de verano' },
  { src: '/fotos/agricultor.webp', alt: 'Un día de cosecha bajo el sol de Paine' },
];

export const VALORES_EXPERIENCIA = [
  ['Adultos', '$10.000 por persona'],
  ['3 a 17 años', '$6.000 por persona'],
  ['0 a 3 años', 'Gratis'],
];
