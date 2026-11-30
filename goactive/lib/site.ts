const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix a /public asset with the deployment base path. */
export const asset = (path: string) => `${BASE}${path}`;

export const SITE = {
  name: "GoActive Fisioterapia",
  tagline: "Fisioterapia & Movimiento",
  city: "Las Palmas de Gran Canaria",
  phone: "672 09 50 53",
  tel: "tel:+34672095053",
  address: {
    street: "C. Concejal García Feo, 3",
    postalCode: "35011",
    locality: "Las Palmas de Gran Canaria",
    region: "Las Palmas",
    country: "ES",
  },
  maps: "https://www.google.com/maps/search/?api=1&query=GoActive+Fisioterapia%2C+C.+Concejal+Garc%C3%ADa+Feo%2C+3%2C+35011+Las+Palmas+de+Gran+Canaria",
  /** Booking channel: the online booking page when NEXT_PUBLIC_BOOKING_URL is set at build time, otherwise the phone. */
  booking: process.env.NEXT_PUBLIC_BOOKING_URL ?? "tel:+34672095053",
  /** WhatsApp stays hidden until the clinic confirms the number is attended. */
  whatsapp: { enabled: false, url: "https://wa.me/34672095053" },
  founder: { name: "Eduardo Ramos", role: "Fundador y fisioterapeuta" },
} as const;

export const NAV = [
  { id: "inicio", label: "Inicio" },
  { id: "anatomia", label: "Anatomía" },
  { id: "tratamientos", label: "Tratamientos" },
  { id: "metodo", label: "Método" },
  { id: "contacto", label: "Contacto" },
] as const;

export const ZONES = [
  { name: "Cervicales", text: "Cuello, base del cráneo y parte alta de la espalda: donde suelen acumularse la tensión y las horas de pantalla.", points: [[51, 17]], side: "right" },
  { name: "Hombros", text: "La articulación con más movilidad del cuerpo. Trabajamos su estabilidad, su fuerza y su recorrido.", points: [[21, 22], [83, 22]], side: "right" },
  { name: "Espalda", text: "Columna dorsal y lumbar: el eje que sostiene cada gesto, desde levantarte hasta entrenar.", points: [[50, 36]], side: "left" },
  { name: "Cadera", text: "El centro del movimiento. Conecta tronco y piernas y condiciona cómo caminas, corres y cargas.", points: [[36, 47], [68, 47]], side: "right" },
  { name: "Rodillas", text: "Soportan impacto y cambios de dirección. Clave en la vuelta a la actividad tras una lesión.", points: [[40, 70], [66, 69]], side: "left" },
  { name: "Tobillos", text: "El primer contacto con el suelo. Su movilidad y su control influyen en todo lo que hay por encima.", points: [[41, 89], [63, 89]], side: "right" },
] as const;

// Treatment list pending validation by the clinic.
export const TREATMENTS = [
  { n: "01", title: "Fisioterapia deportiva", text: "Para quien entrena, compite o simplemente no quiere parar. Abordamos la lesión pensando en tu deporte.", img: "/img/t1.webp", alt: "Atleta en posición de salida sobre una pista de atletismo" },
  { n: "02", title: "Terapia manual", text: "Técnicas aplicadas con las manos sobre músculos y articulaciones, adaptadas a lo que encontramos en la valoración.", img: "/img/t2.webp", alt: "Manos de un fisioterapeuta trabajando sobre la espalda de un paciente" },
  { n: "03", title: "Rehabilitación", text: "Un proceso guiado, paso a paso, para recuperar función después de una lesión o una cirugía.", img: "/img/t3.webp", alt: "Persona subiendo unas escaleras con zapatillas deportivas" },
  { n: "04", title: "Ejercicio terapéutico", text: "El movimiento como tratamiento: ejercicio pautado y progresivo, ajustado a tu punto de partida.", img: "/img/t4.webp", alt: "Deportista de espaldas sosteniendo una barra sobre los hombros" },
  { n: "05", title: "Prevención de lesiones", text: "Detectar puntos débiles y prepararte antes de que aparezca el problema.", img: "/img/t5.webp", alt: "Corredor agachado atándose la zapatilla antes de entrenar" },
] as const;

export const STEPS = [
  { n: "01", title: "Evaluamos", text: "Escuchamos tu caso y valoramos cómo te mueves para entender el origen del problema, no solo el síntoma.", img: "/img/m1.webp", alt: "Fisioterapeuta valorando la rodilla de una deportista" },
  { n: "02", title: "Personalizamos", text: "Diseñamos un plan a tu medida, con objetivos claros y adaptado a tu día a día.", img: "/img/m2.webp", alt: "Manos sujetando una cuerda de entrenamiento" },
  { n: "03", title: "Tratamos", text: "Combinamos trabajo en camilla y ejercicio según lo que necesites en cada fase.", img: "/img/m3.webp", alt: "Eduardo Ramos tratando a un paciente en camilla" },
  { n: "04", title: "Avanzamos", text: "Revisamos tu evolución y ajustamos el plan para que vuelvas a tu actividad con confianza.", img: "/img/m4.webp", alt: "Persona corriendo por un camino al aire libre" },
] as const;
