import type {
  DietaItem,
  MeditacionItem,
  MoodValue,
  RutinaItem,
  UserProfileData,
} from "./types";

/**
 * Deterministic daily pick from a pool based on day of the year.
 */
export function getDailyPick<T>(pool: T[], offset = 0): T | null {
  if (!pool.length) return null;
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (today.getTime() - start.getTime()) / 86_400_000,
  );
  return pool[(dayOfYear + offset) % pool.length];
}

export function getTimeGreeting(name: string): string {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return `Buenos días, ${name}`;
  if (h >= 12 && h < 19) return `Buenas tardes, ${name}`;
  return `Buenas noches, ${name}`;
}

/**
 * Curated daily reflections in neutral Spanish (recovered from legacy catalog + current).
 */

const REFLECTIONS = [
  // 01 · Presencia y conciencia cotidiana
  "No todo pensamiento merece atención; elige cuáles alimentar conscientemente.",
  "Descansar también es avanzar, aunque no produzca resultados visibles hoy.",
  "Escucha tu cuerpo: el cansancio también es una forma de información.",
  "Respira profundo antes de responder; ese segundo puede cambiar toda la conversación.",
  "Cambia el juicio por curiosidad y la ansiedad baja de volumen.",
  "Pequeños hábitos diarios moldean más tu vida que grandes decisiones aisladas.",
  "Hacer pausas conscientes previene errores que el apuro fabrica.",
  "Tu valor no se mide por productividad constante.",
  "El progreso real suele ser silencioso.",
  "La calma se construye, no aparece de golpe.",
  "Sentirte suficiente no depende de cumplirlo todo.",
  "Ser constante importa más que estar con motivación.",
  "Avanzar lento también es avanzar.",
  "El autocuidado empieza por escucharte sin interrumpirte.",
  "Aceptar tus límites libera energía para lo esencial.",
  "Respirar lentamente puede ayudarte a encontrar un momento de calma.",
  "La autocompasión sostiene los hábitos a largo plazo.",
  "No confundas urgencia con importancia.",
  "Hacer menos, pero con presencia, reduce la sobrecarga.",
  "Reconocer avances pequeños sostiene tu ritmo.",
  "No necesitas resolver todo lo que pasa por tu mente.",
  "Estar presente también significa permitirte no tener todas las respuestas.",
  "Observa lo que estás haciendo sin exigirte hacerlo perfectamente.",
  "A veces, prestar atención a lo cotidiano es suficiente.",
  "No conviertas cada momento libre en una tarea pendiente.",
  "Puedes volver al presente tantas veces como lo necesites.",
  "Date permiso para disfrutar sin pensar en lo que viene después.",
  "La atención también se entrena cuando eliges escuchar de verdad.",
  "No necesitas llenar cada silencio.",
  "Un día tranquilo también puede ser un día valioso.",
  "Estar donde estás es una forma de empezar.",

  // 02 · Pensamientos y perspectivas
  "Un pensamiento puede sentirse verdadero sin ser necesariamente un hecho.",
  "No confundas lo que imaginas con lo que realmente está ocurriendo.",
  "Cuestionar una idea no significa invalidar lo que sientes.",
  "Puedes cambiar de perspectiva sin negar tu experiencia.",
  "No todo lo que sale mal significa que todo está saliendo mal.",
  "Evita sacar conclusiones definitivas a partir de un momento difícil.",
  "Pregúntate qué evidencia sostiene aquello que estás pensando.",
  "Una interpretación no es la única explicación posible.",
  "No necesitas anticipar todos los problemas para estar preparado.",
  "Permítete considerar una posibilidad más amable.",
  "Equivocarte en algo no significa ser una persona equivocada.",
  "No conviertas un error puntual en una definición de quién eres.",
  "El pensamiento de todo o nada suele dejar afuera muchos matices.",
  "Puedes reconocer una dificultad sin imaginar el peor desenlace.",
  "Antes de creer una conclusión, pregúntate qué otras explicaciones existen.",
  "No todo lo que piensas sobre ti merece convertirse en una creencia.",
  "La incertidumbre no siempre es una señal de peligro.",
  "A veces, la respuesta más equilibrada está entre dos extremos.",
  "No necesitas tener certeza absoluta para tomar una decisión razonable.",
  "Identificar un pensamiento automático es el primer paso para cuestionarlo.",
  "No te adelantes a conversaciones que todavía no sucedieron.",
  "Tu mente intenta encontrar patrones, pero no siempre acierta.",
  "Una experiencia difícil no determina cómo serán todas las demás.",
  "Puedes observar un pensamiento sin obedecerlo.",
  "No confundas una predicción negativa con una certeza.",
  "Darte otra perspectiva también es una forma de cuidarte.",
  "No todo silencio significa rechazo.",
  "Aprender a pensar con flexibilidad requiere práctica, no perfección.",

  // 03 · Emociones y aceptación
  "Sentir algo intensamente no significa que tengas que actuar de inmediato.",
  "Todas las emociones pueden aportar información, incluso las incómodas.",
  "No necesitas justificar lo que sientes para permitirte sentirlo.",
  "La tristeza no es un fracaso del bienestar.",
  "Puedes sentir miedo y aun así dar un pequeño paso.",
  "Reconocer una emoción es distinto de dejar que decida por ti.",
  "No te apresures a solucionar una emoción que primero necesita ser escuchada.",
  "La frustración también puede señalar algo que te importa.",
  "No tienes que estar de buen humor para tratarte bien.",
  "Permitir una emoción no significa resignarte a una situación.",
  "A veces, ponerle nombre a lo que sientes ayuda a comprenderlo.",
  "No todas las emociones necesitan una respuesta inmediata.",
  "Puedes sentir dos cosas distintas al mismo tiempo.",
  "La calma no exige que desaparezcan todas tus preocupaciones.",
  "No te juzgues por tener un día emocionalmente difícil.",
  "Aceptar lo que sientes no significa que quieras seguir sintiéndolo.",
  "Date tiempo para entender qué hay detrás de una reacción.",
  "No todo malestar es una señal de que algo está mal contigo.",
  "Puedes acompañarte incluso cuando no sabes exactamente qué necesitas.",
  "Las emociones cambian; no son estados permanentes.",
  "No tienes que encontrarle un lado positivo a cada experiencia.",
  "Reconocer que algo te duele puede ser el comienzo de cuidarte.",
  "La incomodidad también forma parte de aprender cosas nuevas.",
  "A veces, lo que necesitas no es una solución, sino un poco de espacio.",
  "No confundas controlar tus emociones con reprimirlas.",
  "Date permiso para sentir sin convertir cada emoción en un problema.",
  "Escuchar tus emociones puede ayudarte a reconocer tus necesidades.",
  "Puedes atravesar un momento difícil sin definir toda tu vida a partir de él.",
  "No tienes que apresurar tu propio proceso.",
  "Ser emocionalmente consciente también implica saber cuándo pedir ayuda.",
  "Tus emociones merecen atención, no obediencia automática.",

  // 04 · Autocompasión y autoestima
  "Háblate con la misma consideración que ofrecerías a alguien que quieres.",
  "No necesitas ganarte el derecho a descansar.",
  "Tu valor permanece incluso cuando no alcanzas tus objetivos.",
  "No eres menos valioso por necesitar ayuda.",
  "Tratarte con amabilidad no significa dejar de responsabilizarte.",
  "Puedes reconocer tus errores sin castigarte por ellos.",
  "No necesitas compararte para reconocer tus propias capacidades.",
  "Ser suficiente no significa dejar de crecer.",
  "Tu identidad es mucho más amplia que tus logros.",
  "No te exijas superar inmediatamente aquello que te costó aprender.",
  "Mereces respeto incluso cuando estás atravesando una etapa difícil.",
  "No conviertas la autocrítica en tu única herramienta para mejorar.",
  "Puedes estar orgulloso de ti sin sentir que todo está resuelto.",
  "No tienes que demostrar constantemente que eres capaz.",
  "Tu ritmo no necesita parecerse al de otras personas.",
  "Reconoce lo que haces bien sin minimizarlo.",
  "No necesitas ser perfecto para ser digno de cariño.",
  "Permítete aprender sin avergonzarte de estar empezando.",
  "La autoestima también se construye cumpliendo pequeños compromisos contigo.",
  "No confundas exigirte demasiado con tener altas aspiraciones.",
  "Puedes cambiar aquello que no te gusta de ti sin rechazarte.",
  "Tratarte con paciencia también es una decisión consciente.",
  "No necesitas tener todo bajo control para confiar en ti.",
  "Tu historia merece comprensión, incluso en sus capítulos difíciles.",
  "No te hables como si fueras tu propio enemigo.",
  "Reconoce tu esfuerzo, incluso cuando el resultado no fue el esperado.",
  "Ser amable contigo no te vuelve menos responsable.",
  "No tienes que justificar tus necesidades para que sean importantes.",
  "Aprender a valorarte también implica reconocer tus límites.",
  "No eres una versión incompleta de alguien que todavía no llegaste a ser.",

  // 05 · Hábitos y pequeños pasos
  "No esperes a sentir motivación para comenzar con algo pequeño.",
  "Un hábito sostenible vale más que una rutina perfecta que no puedes mantener.",
  "Empezar durante cinco minutos también cuenta.",
  "No necesitas cambiar toda tu vida para mejorar un aspecto de ella.",
  "Haz que tus objetivos sean lo suficientemente pequeños como para empezar.",
  "La repetición amable construye más que la exigencia constante.",
  "Un día sin cumplir tu rutina no elimina todo lo que construiste.",
  "Ajustar un hábito no significa abandonarlo.",
  "La motivación puede aparecer después de comenzar, no necesariamente antes.",
  "El entorno puede facilitar decisiones que de otro modo cuestan más.",
  "No confundas una interrupción con el final de un proceso.",
  "Los cambios pequeños necesitan tiempo para mostrar sus efectos.",
  "Elige hábitos que acompañen tu vida real, no una vida idealizada.",
  "Puedes retomar algo sin compensar los días que no lo hiciste.",
  "La flexibilidad ayuda a sostener los compromisos a largo plazo.",
  "No todos los días tienen que rendir de la misma manera.",
  "Una rutina saludable también debe dejar espacio para vivir.",
  "Celebra la decisión de empezar, no solamente el resultado.",
  "Si algo no funciona, revisa el método antes de culparte.",
  "Construir constancia también significa aprender a volver.",
  "No necesitas hacer mucho para hacer algo significativo.",
  "Los hábitos se adaptan a las personas; no al revés.",
  "Una acción pequeña puede interrumpir un ciclo de postergación.",
  "Organizar tu entorno puede reducir el esfuerzo de empezar.",
  "No conviertas tus herramientas de bienestar en nuevas obligaciones.",
  "La consistencia también admite pausas y cambios de ritmo.",
  "A veces, mantener un hábito significa hacerlo de una manera diferente.",
  "El progreso sostenible necesita espacio para la vida cotidiana.",
  "No midas tu compromiso por un único día.",
  "Cada vez que retomas algo, estás practicando la constancia.",
  "Elegir una acción posible es mejor que esperar condiciones perfectas.",

  // 06 · Cuerpo, descanso y bienestar físico
  "Tu cuerpo no es un proyecto que necesita correcciones constantes.",
  "Descansar es una necesidad, no un premio por haber hecho suficiente.",
  "El movimiento puede ser una forma de disfrutar y conectar con tu cuerpo.",
  "No todos los días necesitas la misma cantidad de energía.",
  "Escuchar el hambre y la saciedad también forma parte del autocuidado.",
  "La alimentación merece ser una fuente de nutrición y disfrute.",
  "No reduzcas tu bienestar a un número o una medida corporal.",
  "Moverte de una manera agradable también cuenta como actividad física.",
  "Dormir es parte del cuidado de tu salud, no tiempo perdido.",
  "Tu cuerpo merece respeto en todas sus etapas.",
  "No necesitas sentirte bien físicamente todos los días para cuidarte.",
  "Una pausa puede ayudarte a reconocer qué necesita tu cuerpo.",
  "El cansancio persistente merece atención, no solamente más esfuerzo.",
  "La hidratación es un gesto sencillo que acompaña tu bienestar.",
  "El descanso no tiene que ser productivo para ser valioso.",
  "No todos los cuerpos necesitan las mismas rutinas.",
  "La actividad física también puede adaptarse a tus posibilidades.",
  "Disfrutar de una comida no necesita justificación.",
  "Tu bienestar físico no depende de alcanzar una apariencia determinada.",
  "Prestar atención a tus señales corporales puede ayudarte a tomar mejores decisiones.",
  "Un día de menor actividad no define tu compromiso con tu salud.",
  "El sueño y la recuperación también forman parte de cualquier proceso de cambio.",
  "No ignores tus necesidades físicas para cumplir expectativas externas.",
  "Cuidar tu cuerpo también significa respetar sus limitaciones.",
  "El bienestar se construye con hábitos posibles, no con castigos.",
  "Puedes agradecerle a tu cuerpo todo lo que te permite experimentar.",
  "Comer con tranquilidad también es una forma de estar presente.",
  "No existe una única manera correcta de moverse.",
  "Tu cuerpo merece cuidado incluso cuando no estás conforme con él.",
  "Busca actividades que te hagan sentir bien, no solamente aquellas que prometen resultados.",

  // 07 · Valores, propósito e identidad
  "No necesitas tener un propósito definido para vivir una vida significativa.",
  "Pregúntate qué cosas son importantes para ti, más allá de las expectativas ajenas.",
  "Tus valores pueden orientarte incluso cuando no sabes cuál es el próximo paso.",
  "No confundas lo que deseas con lo que crees que deberías desear.",
  "Puedes cambiar de dirección sin considerar que todo lo anterior fue un error.",
  "Una vida significativa también se construye con momentos cotidianos.",
  "No necesitas tener todo resuelto para avanzar hacia algo que te importa.",
  "Tus prioridades pueden cambiar a medida que cambian tus circunstancias.",
  "Haz espacio para las actividades que te conectan con lo que valoras.",
  "No midas una vida valiosa solamente por sus grandes acontecimientos.",
  "Puedes elegir un camino diferente al que imaginaste inicialmente.",
  "Tus intereses merecen espacio aunque no se conviertan en logros.",
  "No necesitas convertir cada pasión en una obligación.",
  "Identificar lo que no quieres también puede ayudarte a encontrar tu dirección.",
  "Tus decisiones pueden reflejar tus valores incluso cuando son pequeñas.",
  "No dejes que la comparación decida qué debería importarte.",
  "Puedes construir una vida propia sin tener que explicarla constantemente.",
  "El sentido también aparece en los vínculos, el disfrute y la curiosidad.",
  "No tienes que ser la misma persona que eras hace unos años.",
  "Date permiso para explorar sin saber todavía dónde vas a terminar.",
  "Lo que te importa puede cambiar, y eso también es parte de crecer.",
  "No necesitas encontrar una única respuesta para todas tus preguntas.",
  "Elegir de acuerdo con tus valores puede ser más importante que agradar a todos.",
  "Una decisión imperfecta puede acercarte a algo que realmente valoras.",
  "No confundas el reconocimiento externo con la satisfacción personal.",
  "Puedes construir significado a través de pequeñas elecciones cotidianas.",
  "Ser fiel a ti mismo también implica permitirte cambiar.",
  "No todo lo importante tiene que convertirse en una meta.",
  "Tu identidad no está limitada a lo que haces para los demás.",
  "Date la oportunidad de descubrir qué te hace sentir conectado con tu vida.",
  "No necesitas llegar a ningún lugar para empezar a vivir de acuerdo con tus valores.",

  // 08 · Vínculos, comunicación y límites
  "Escuchar también significa intentar comprender antes de responder.",
  "Poner límites no es rechazar a alguien; es reconocer tus propias necesidades.",
  "No eres responsable de controlar todas las emociones de los demás.",
  "Puedes expresar lo que necesitas sin disculparte por existir.",
  "Una conversación difícil puede ser una oportunidad para comprenderse mejor.",
  "No todos los desacuerdos significan que una relación está fallando.",
  "Pedir ayuda también es una forma de fortaleza.",
  "No necesitas estar disponible para todo el mundo todo el tiempo.",
  "Los vínculos saludables permiten que ambas personas tengan espacio propio.",
  "No supongas que los demás conocen tus necesidades si nunca las expresaste.",
  "Puedes decir que no sin convertirlo en una explicación interminable.",
  "La empatía también necesita límites para ser sostenible.",
  "No todas las relaciones tienen que ocupar el mismo espacio en tu vida.",
  "Expresar una incomodidad a tiempo puede evitar resentimientos.",
  "Aprender a recibir cariño también forma parte de construir vínculos.",
  "No tienes que resolver los problemas de todos para demostrar que te importan.",
  "Una relación sana no exige que abandones quién eres.",
  "Puedes querer a alguien y reconocer que necesitas distancia.",
  "La comunicación mejora cuando dejamos espacio para escuchar otras perspectivas.",
  "No confundas evitar un conflicto con resolverlo.",
  "Agradecer un gesto pequeño también fortalece los vínculos.",
  "Permítete construir relaciones en las que puedas ser auténtico.",
  "No necesitas responder inmediatamente a cada mensaje o solicitud.",
  "La confianza se construye con respeto y coherencia, no con perfección.",
  "Puedes reconocer el punto de vista de alguien sin compartirlo.",
  "No todas las expectativas ajenas tienen que convertirse en tus responsabilidades.",
  "Pedir una aclaración es mejor que construir una historia a partir de una suposición.",
  "Los vínculos también necesitan momentos de tranquilidad y silencio.",
  "Aprender a disculparte no significa asumir culpas que no te corresponden.",
  "El respeto propio también se refleja en las relaciones que eliges cuidar.",
  "Dejarte acompañar puede hacer más livianas algunas experiencias.",

  // 09 · Estrés, incertidumbre y resiliencia
  "No necesitas resolver hoy todos los problemas que podrían aparecer mañana.",
  "Concéntrate en aquello sobre lo que realmente tienes alguna influencia.",
  "La incertidumbre es parte de la vida, no necesariamente una amenaza.",
  "Puedes hacer una pausa incluso cuando hay muchas cosas pendientes.",
  "No confundas estar ocupado con estar avanzando.",
  "Dividir un problema grande en partes pequeñas puede hacerlo más abordable.",
  "No necesitas encontrar una solución perfecta para dar el siguiente paso.",
  "A veces, aceptar lo que no puedes controlar libera energía para lo que sí.",
  "Un momento de estrés no significa que hayas perdido todo tu equilibrio.",
  "Identifica qué necesita atención ahora y qué puede esperar.",
  "No tomes decisiones importantes solamente para escapar de una emoción incómoda.",
  "Pedir apoyo antes de llegar al límite también es prevención.",
  "Puedes atravesar la incertidumbre sin tener que eliminarla.",
  "No todo problema requiere una respuesta inmediata.",
  "La flexibilidad es una herramienta importante frente a los cambios.",
  "Reconocer que algo te supera puede ser el primer paso para buscar recursos.",
  "No necesitas anticipar cada escenario para sentirte preparado.",
  "A veces, lo más útil es volver a lo que está pasando en este momento.",
  "Tu capacidad de adaptación no exige que todo te resulte fácil.",
  "Un contratiempo no invalida todo lo que has conseguido.",
  "Permítete revisar tus planes cuando las circunstancias cambian.",
  "No conviertas cada dificultad en una prueba de tu capacidad personal.",
  "Respeta tus tiempos cuando estás atravesando una situación exigente.",
  "Puedes hacer lo posible sin asumir que todo depende de ti.",
  "Reconocer tus recursos también es parte de afrontar un desafío.",
  "No necesitas demostrar fortaleza ocultando que algo te cuesta.",
  "A veces, avanzar significa detenerte y reorganizarte.",
  "La resiliencia también incluye descansar y dejarte ayudar.",
  "No todo tiene que resolverse hoy para que hoy pueda ser un buen día.",
  "Puedes recuperar el equilibrio de a poco, sin apurarte.",

  // 10 · Motivación, cambios y aprendizaje
  "No necesitas sentirte preparado al cien por ciento para empezar.",
  "Aprender algo nuevo implica atravesar momentos de confusión.",
  "El error puede ofrecer información útil si te permites observarlo.",
  "No compares tu comienzo con el proceso avanzado de otra persona.",
  "Cambiar de estrategia también es una forma de perseverar.",
  "La curiosidad puede abrir caminos que la exigencia suele cerrar.",
  "No tienes que dominar algo para disfrutar de aprenderlo.",
  "Cada experiencia puede ayudarte a reconocer qué funciona para ti.",
  "No confundas la dificultad de aprender con la incapacidad de hacerlo.",
  "Puedes celebrar un avance aunque todavía quede mucho por recorrer.",
  "No todos los cambios se sienten bien mientras están ocurriendo.",
  "La paciencia te permite aprender sin convertir cada paso en un examen.",
  "A veces, probar algo diferente es más útil que insistir de la misma manera.",
  "No necesitas aprovechar cada oportunidad para estar creciendo.",
  "Permítete comenzar de nuevo sin tratar el pasado como tiempo perdido.",
  "Los resultados no siempre muestran todo el esfuerzo que hubo detrás.",
  "Una meta puede cambiar cuando descubres algo nuevo sobre ti.",
  "No necesitas competir para encontrar motivación.",
  "Aprender a detenerte también puede mejorar la forma en que avanzas.",
  "Reconoce las habilidades que desarrollaste mientras resolvías dificultades.",
  "No esperes resultados inmediatos de procesos que necesitan tiempo.",
  "Puedes avanzar con dudas y seguir aprendiendo en el camino.",
  "La práctica imperfecta también construye experiencia.",
  "No conviertas cada interés en una obligación de destacar.",
  "Permítete disfrutar el proceso, incluso cuando el resultado todavía está lejos.",
  "La motivación fluctúa; por eso conviene construir caminos sostenibles.",
  "Puedes modificar tus objetivos sin considerar que estás fracasando.",
  "No necesitas tener una respuesta definitiva para dar un primer paso.",
  "Cada etapa de aprendizaje tiene su propio ritmo.",
  "Crecer también significa reconocer cuándo un método dejó de servirte.",
  "No te exijas ser experto en algo que recién estás descubriendo.",

  // 11 · Gratitud, disfrute y conexión cotidiana
  "Agradecer algo pequeño no significa ignorar aquello que te preocupa.",
  "Permítete disfrutar de un momento sin convertirlo en una oportunidad de mejora.",
  "La alegría no siempre necesita una ocasión especial.",
  "Presta atención a las cosas sencillas que hacen más amable tu día.",
  "No postergues todo lo que disfrutas para cuando hayas terminado tus obligaciones.",
  "Un momento agradable también merece ocupar un lugar en tu memoria.",
  "Puedes encontrar belleza en lo cotidiano sin tener que buscarla constantemente.",
  "Reconocer algo bueno no elimina las dificultades, pero amplía tu perspectiva.",
  "Date permiso para hacer algo solamente porque te gusta.",
  "Compartir un momento con alguien también puede ser una forma de autocuidado.",
  "No necesitas fotografiar cada experiencia para conservar su valor.",
  "Disfrutar del presente no significa dejar de pensar en el futuro.",
  "A veces, una conversación tranquila puede cambiar el tono de todo un día.",
  "Reconoce las pequeñas cosas que te hacen sentir en casa.",
  "La curiosidad mantiene abierta la posibilidad de descubrir algo nuevo.",
  "No subestimes el valor de una pausa agradable.",
  "Permítete reír incluso cuando no todo está resuelto.",
  "La gratitud puede convivir con la tristeza, el cansancio y la incertidumbre.",
  "Busca momentos de conexión con aquello que te rodea.",
  "No conviertas el disfrute en otra tarea que debas cumplir.",
  "Un día común también puede guardar algo memorable.",
  "Presta atención a las personas que hacen tu vida un poco más amable.",
  "No necesitas grandes experiencias para sentirte conectado con la vida.",
  "Date tiempo para hacer cosas que despierten tu curiosidad.",
  "Apreciar lo que tienes no significa renunciar a lo que deseas.",
  "Permítete recibir los momentos buenos sin anticipar cuándo terminarán.",
  "El descanso, el juego y la creatividad también enriquecen la vida.",
  "A veces, lo cotidiano se vuelve especial cuando realmente estás presente.",
  "Haz espacio para aquello que te devuelve la sensación de disfrute.",
  "No todo lo valioso necesita producir un resultado.",

  // 12 · Integración, reflexión y continuidad
  "Mira cuánto has aprendido sin exigir que todo haya sido perfecto.",
  "No necesitas cerrar una etapa con todas las respuestas.",
  "Reconocer lo que cambió también te ayuda a comprender quién eres hoy.",
  "Puedes valorar tu recorrido incluso si no llegaste a donde imaginabas.",
  "No conviertas el pasado en una lista de cosas que deberías haber hecho.",
  "Lo que hoy sabes puede ayudarte a tratar con más paciencia a tu versión anterior.",
  "Permítete soltar expectativas que ya no representan tus necesidades.",
  "No necesitas empezar de cero para hacer algunos cambios.",
  "Reconoce qué experiencias te enseñaron algo sobre tus límites.",
  "Tu bienestar merece atención también en los períodos tranquilos.",
  "No midas un proceso completo por sus momentos más difíciles.",
  "Puedes conservar lo que te hace bien y dejar atrás lo que ya no funciona.",
  "Agradece tus esfuerzos sin exigirles que hayan sido perfectos.",
  "No necesitas tener una versión definitiva de ti mismo.",
  "Cada etapa puede enseñarte una manera diferente de cuidarte.",
  "Date permiso para cambiar tus prioridades.",
  "El autocuidado no es un destino al que llegas, sino una relación que construyes.",
  "Puedes reconocer tus necesidades actuales sin compararlas con las de antes.",
  "No todo lo que termina tiene que considerarse una pérdida.",
  "Recuerda que descansar también forma parte de los procesos largos.",
  "No necesitas convertir tus aprendizajes en nuevas exigencias.",
  "Permítete llevar contigo aquello que te ayudó a crecer.",
  "Tu camino no necesita parecerse al de nadie más.",
  "Puedes sentir orgullo por lo que atravesaste sin romantizar las dificultades.",
  "No tienes que esperar una fecha especial para volver a cuidarte.",
  "Reconocer que necesitas cambiar de rumbo también es una forma de avanzar.",
  "No todo progreso es visible, medible o fácil de explicar.",
  "Puedes construir bienestar incluso en etapas de incertidumbre.",
  "Date crédito por las veces que elegiste tratarte con más amabilidad.",
  "No necesitas convertirte en otra persona para construir una vida que disfrutes.",
  "Siempre puedes volver a empezar desde el lugar en el que estás.",
];

export function getDailyReflection(): string {
  return getDailyPick(REFLECTIONS) ?? REFLECTIONS[0];
}

/**
 * Builds 3 achievable micro-actions tailored to the user's onboarding profile
 * (mobility/disability, goals, stress, sleep) and time of day.
 */
export function buildPersonalizedChecklist(
  profile?: UserProfileData | null,
): { id: string; text: string }[] {
  const mobilityNeeds = profile?.mobilityNeeds ?? [];
  const hasMobilityConsideration =
    mobilityNeeds.some((m) => m !== "none") ||
    (Boolean(profile?.disability) &&
      !["ninguna", "no", "sin limitaciones"].includes(
        profile?.disability?.toLowerCase().trim() ?? "",
      ));

  const goalsList = profile?.objetivos ?? [];
  const goalsText = goalsList.join(" ").toLowerCase();
  const hasSleepChallenge = (profile?.sleepChallenges ?? []).some(
    (s) => s !== "none",
  );
  const wantsSleep =
    goalsList.includes("improve_sleep") ||
    hasSleepChallenge ||
    goalsText.includes("sueño") ||
    goalsText.includes("descanso") ||
    ["malo", "muy malo", "muy-malo", "regular"].includes(
      profile?.sleepQuality?.toLowerCase() ?? "",
    );
  const wantsCalm =
    goalsList.includes("reduce_stress") ||
    profile?.stressLevel === "high" ||
    goalsText.includes("estrés") ||
    goalsText.includes("ansiedad") ||
    ["alto", "muy alto", "muy-alto"].includes(
      profile?.stress?.toLowerCase() ?? "",
    );

  const morningPool = hasMobilityConsideration
    ? [
        "Tomar un vaso de agua al despertar",
        "Hacer 3 minutos de movilidad suave sentado o de pie, si resulta cómodo",
        "Exponerte a luz natural durante 5 minutos, si es posible",
        "Tomar un minuto para reconocer tu nivel de energía y adaptar el ritmo del día",
        "Acomodar tu espacio para tener a mano lo que necesitarás durante la mañana",
        "Elegir una prioridad para hoy y definir su primer paso más pequeño",
        "Hacer una pausa de 2 minutos para respirar a un ritmo natural y cómodo",
        "Elegir una forma de movimiento adaptada a tus posibilidades o cambiar de postura si lo necesitas",
        "Dejar preparado un objeto que facilite tu primera actividad del día",
        "Comenzar con una tarea sencilla que puedas realizar en solo 5 minutos",
        "Identificar un apoyo o ajuste que podría hacer tu día más cómodo y prepararlo",
        "Iniciar la mañana con una canción o un audio que disfrutes",
      ]
    : [
        "Tomar un vaso de agua al despertar",
        "Realizar 5 minutos de estiramientos suaves",
        "Desayunar sin pantallas al menos unos minutos",
        "Exponerte a luz natural durante 5 a 10 minutos",
        "Anotar una prioridad para hoy y el primer paso para alcanzarla",
        "Comenzar el día con una tarea pequeña que puedas terminar en 5 minutos",
        "Planificar dos pausas breves para evitar acumular cansancio",
        "Elegir una intención para el día que conecte con lo que valoras",
        "Dedicar 2 minutos a ordenar únicamente tu espacio inmediato",
        "Escuchar una canción que te ayude a empezar la mañana con buena energía",
        "Silenciar las notificaciones durante los primeros 15 minutos de concentración",
        "Hacer una pausa para reconocer cómo te sientes antes de organizar tus expectativas",
      ];

  const middayPool = wantsCalm
    ? [
        "Hacer 3 respiraciones cómodas antes de comenzar tu siguiente tarea",
        "Tomar una pausa de 2 minutos lejos de la pantalla",
        "Soltar hombros y mandíbula conscientemente, sin forzar el movimiento",
        "Hacer un ejercicio de grounding: identificar 5 cosas que ves, 4 que sientes y 3 que escuchas",
        "Ponerle nombre a la emoción que estás sintiendo y reconocer qué necesitas",
        "Anotar una preocupación y pensar en una pequeña acción que sí esté bajo tu control",
        "Observar durante 30 segundos el contacto de tu cuerpo con el asiento, el suelo o algún apoyo",
        "Preguntarte qué parte de la situación puedes gestionar y cuál necesitas soltar por ahora",
        "Reemplazar una frase de autocrítica por otra más comprensiva y realista",
        "Reducir los estímulos durante 3 minutos: bajar el volumen, alejarte del ruido o cerrar una pantalla",
        "Enviar un mensaje breve a alguien con quien disfrutes conectar",
        "Hacer una pausa para cambiar de postura o realizar un movimiento que te resulte cómodo",
      ]
    : [
        "Hacer una pausa activa de 5 a 10 minutos, adaptada a tus posibilidades",
        "Beber agua conscientemente a media tarde",
        "Revisar tu postura corporal y relajar el cuello si notas tensión",
        "Elegir una tarea importante y dedicarle 10 a 15 minutos de atención sin interrupciones",
        "Silenciar las notificaciones durante 20 minutos para reducir las distracciones",
        "Dividir una tarea pendiente en un primer paso que puedas completar hoy",
        "Alternar una actividad frente a la pantalla con una pausa breve para descansar la atención",
        "Abrir una ventana o acercarte a un espacio con luz natural durante unos minutos",
        "Hacer una pausa de movimiento: caminar, desplazarte, mover los brazos o cambiar de postura según te resulte cómodo",
        "Pedir ayuda o aclarar una duda antes de seguir dedicando tiempo a algo que te está bloqueando",
        "Anotar una idea pendiente para retomarla después, en lugar de interrumpir lo que estás haciendo",
        "Separar tus pendientes en dos grupos: lo que necesita atención hoy y lo que puede esperar",
      ];

  const eveningPool = wantsSleep
    ? [
        "Bajar el brillo de las pantallas 30 minutos antes de dormir",
        "Preparar un ambiente de descanso lo más silencioso, oscuro y fresco posible",
        "Mantener un horario de descanso parecido al habitual, dentro de lo posible",
        "Elegir una bebida sin cafeína para acompañar tu rutina nocturna",
        "Cerrar el día con 1 minuto de respiración tranquila, sin intentar controlar cómo te sientes",
        "Reducir las luces del ambiente para comenzar a señalarle al cuerpo que se acerca el descanso",
        "Dedicar 5 minutos a una lectura o un audio relajante",
        "Anotar un pendiente de mañana y el primer paso para retomarlo, dejando el resto para después",
        "Activar el modo no molestar para reducir interrupciones durante la noche",
        "Darte una ducha tibia o realizar una pequeña rutina de cuidado personal que disfrutes",
        "Evitar consumir más cafeína cerca de tu horario de descanso si notas que afecta tu sueño",
        "Dejar preparado algo de tu mañana para reducir decisiones y preocupaciones al despertar",
      ]
    : [
        "Cerrar pendientes mentales anotando una idea para mañana",
        "Dedicar 5 minutos a una lectura o audio tranquilo",
        "Reconocer algo que hayas podido resolver o gestionar durante el día",
        "Identificar un momento sencillo que hayas disfrutado, sin obligarte a encontrar algo positivo",
        "Cerrar las pestañas y aplicaciones de trabajo para marcar el final de la jornada",
        "Preparar una pequeña cosa que facilite tu mañana siguiente",
        "Enviar un mensaje o dedicar unos minutos a conectar con alguien importante",
        "Reservar 10 minutos para una actividad que disfrutes sin convertirla en una obligación",
        "Ordenar un pequeño espacio para comenzar mañana con menos estímulos visuales",
        "Preguntarte qué necesitaste hoy y qué podrías ofrecerte mañana",
        "Elegir un pendiente que pueda esperar y anotar cómo retomarlo cuando sea oportuno",
        "Dedicar 3 minutos a una pausa consciente para reconocer cómo termina tu día",
      ];

  return [
    { id: "morning", text: getDailyPick(morningPool) ?? morningPool[0] },
    { id: "midday", text: getDailyPick(middayPool, 1) ?? middayPool[0] },
    { id: "evening", text: getDailyPick(eveningPool, 2) ?? eveningPool[0] },
  ];
}

/**
 * Selects the most appropriate meditation for the user's current mood or time of day.
 */
export function getContextualMeditation(
  meditaciones: MeditacionItem[],
  mood: MoodValue | null,
): MeditacionItem | null {
  if (!meditaciones.length) return null;

  const byId = (id: string) => meditaciones.find((m) => m.id === id);

  if (mood === "dificil") {
    return (
      byId("ansiedad") ?? byId("express") ?? byId("paz") ?? meditaciones[0]
    );
  }
  if (mood === "baja_energia") {
    return byId("express") ?? byId("tension") ?? meditaciones[0];
  }

  const h = new Date().getHours();
  if (h >= 5 && h < 12) {
    return byId("matutina") ?? byId("empezar_positivo") ?? meditaciones[0];
  }
  if (h >= 12 && h < 19) {
    return (
      byId("express") ?? byId("tension") ?? byId("ansiedad") ?? meditaciones[0]
    );
  }
  return byId("dormir") ?? byId("paz") ?? meditaciones[0];
}

/**
 * Extracts a concrete recipe suggestion from the user's recommended meal plan
 * based on the current time of day, so nutrition feels immediately actionable.
 * Always returns an actual recipe (never the full plan as the main item).
 */
interface MealRecipeSource {
  id: string;
  name?: string;
  title?: string;
  time?: string;
}

export interface MealTimesConfig {
  breakfastTime?: string;
  lunchTime?: string;
  snackTime?: string;
  dinnerTime?: string;
}

function parseTimeToMinutes(value: string | undefined, fallback: number): number {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return fallback;
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h > 23 || m > 59) return fallback;
  return h * 60 + m;
}

const WEEKDAYS_ES = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

function mealMatchesSlot(label: string | undefined, slot: string): boolean {
  if (!label) return false;
  const l = label.toLowerCase();
  if (slot === "desayuno") return l.includes("desayuno");
  if (slot === "almuerzo") return l.includes("almuerzo") || l.includes("comida");
  if (slot === "snack") return l.includes("snack") || l.includes("merienda");
  if (slot === "cena") return l.includes("cena");
  return false;
}

export function getMealOfMoment(
  dietas: DietaItem[],
  globalRecipes: MealRecipeSource[] = [],
  mealTimes?: MealTimesConfig,
): {
  mealLabel: string;
  recipeTitle: string;
  recipeId?: string;
  recipeTime?: string;
  dietTitle: string;
  dietSlug: string;
} | null {
  const dailyDiet = getDailyPick(dietas);
  if (!dailyDiet) return null;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const lunchMin = parseTimeToMinutes(mealTimes?.lunchTime, 13 * 60);
  const snackMin = parseTimeToMinutes(mealTimes?.snackTime, 16 * 60 + 30);
  const dinnerMin = parseTimeToMinutes(mealTimes?.dinnerTime, 20 * 60);

  const targetSlot =
    nowMinutes < lunchMin
      ? "desayuno"
      : nowMinutes < snackMin
        ? "almuerzo"
        : nowMinutes < dinnerMin
          ? "snack"
          : "cena";

  const slotDisplayName: Record<string, string> = {
    desayuno: "Desayuno",
    almuerzo: "Almuerzo",
    snack: "Snack",
    cena: "Cena",
  };

  const schedule = dailyDiet.schedule ?? [];
  const todayName = WEEKDAYS_ES[now.getDay()];

  // Case 1: Single-day diet where schedule stages are named after meal slots (Desayuno, Almuerzo, Snack, Cena)
  const slotStage = schedule.find((s) => mealMatchesSlot(s.name, targetSlot));

  let candidateMeals: typeof schedule[number]["meals"] = [];
  if (slotStage) {
    candidateMeals = slotStage.meals ?? [];
  } else {
    // Case 2: Multi-day diet where schedule stages are weekdays (Lunes, Martes, ...)
    const dayStage =
      schedule.find((s) => s.name.toLowerCase() === todayName) ?? schedule[0];
    const dayMeals = dayStage?.meals ?? [];
    const matchingMeal = dayMeals.find(
      (m) =>
        mealMatchesSlot(m.type, targetSlot) ||
        mealMatchesSlot(m.name, targetSlot),
    );
    candidateMeals = matchingMeal ? [matchingMeal] : dayMeals;
  }

  const resolveRecipe = (id: string): MealRecipeSource | undefined =>
    dailyDiet.recipes?.find((r) => r.id === id) ??
    globalRecipes.find((r) => r.id === id);

  // Try to find an actual recipe from the matching meal slot first.
  const mealOptions = candidateMeals ?? [];
  let resolvedRecipeId: string | undefined;
  let resolvedRecipe: MealRecipeSource | undefined;
  for (const option of mealOptions) {
    for (const id of option.recipeIds ?? []) {
      const found = resolveRecipe(id);
      if (found) {
        resolvedRecipeId = id;
        resolvedRecipe = found;
        break;
      }
    }
    if (resolvedRecipe) break;
  }

  // Fallback: first resolvable recipe anywhere in the plan schedule.
  if (!resolvedRecipe) {
    for (const day of schedule) {
      for (const option of day.meals ?? []) {
        for (const id of option.recipeIds ?? []) {
          const found = resolveRecipe(id);
          if (found) {
            resolvedRecipeId = id;
            resolvedRecipe = found;
            break;
          }
        }
        if (resolvedRecipe) break;
      }
      if (resolvedRecipe) break;
    }
  }

  // Final fallback: a recipe embedded directly in the plan.
  if (!resolvedRecipe) {
    const embedded = dailyDiet.recipes?.[0];
    if (embedded) {
      resolvedRecipeId = embedded.id;
      resolvedRecipe = embedded;
    }
  }

  if (!resolvedRecipe) return null;

  const recipeTitle = resolvedRecipe.title ?? resolvedRecipe.name;
  if (!recipeTitle) return null;

  return {
    mealLabel: slotDisplayName[targetSlot] ?? "Alimentación",
    recipeTitle,
    recipeId: resolvedRecipeId,
    recipeTime: resolvedRecipe.time ?? dailyDiet.duration,
    dietTitle: dailyDiet.title,
    dietSlug: dailyDiet.slug,
  };
}

export function getMinutesFromDuration(duration?: string): number {
  if (!duration) return 15;
  const match = duration.match(/\d+/);
  return match ? parseInt(match[0], 10) : 15;
}

export function pickGentlestRoutine(rutinas: RutinaItem[]): RutinaItem | null {
  if (!rutinas.length) return null;
  const sorted = [...rutinas].sort(
    (a, b) =>
      getMinutesFromDuration(a.duration) - getMinutesFromDuration(b.duration),
  );
  return sorted[0];
}
