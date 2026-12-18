/* Spanish 0530 speaking practice: conversation questions by topic area, and role-play situations.
   Questions are original practice prompts written in the style of the exam. */
window.SPEAK = {
  areas: [
    { id: 'A', name: 'Everyday activities', qs: [
      ['¿Cómo es un día típico en tu instituto?', 'present'],
      ['¿Qué asignaturas te gustan más y por qué?', 'opinion'],
      ['¿Qué hiciste el fin de semana pasado?', 'preterite'],
      ['¿Qué comiste ayer? ¿Fue sano?', 'preterite'],
      ['¿Qué vas a hacer después de los exámenes?', 'future'],
      ['¿Qué haces para estar en forma?', 'present'],
      ['¿Cómo era tu rutina cuando eras pequeño/a?', 'imperfect'],
      ['¿Qué cambiarías de tu instituto si pudieras?', 'conditional']
    ]},
    { id: 'B', name: 'Personal and social life', qs: [
      ['Describe a tu familia. ¿Con quién te llevas mejor?', 'present'],
      ['¿Ayudas en casa? ¿Qué hiciste la semana pasada para ayudar?', 'preterite'],
      ['¿Cómo celebraste tu último cumpleaños?', 'preterite'],
      ['¿Qué haces en tu tiempo libre?', 'present'],
      ['¿Prefieres salir con amigos o quedarte en casa? ¿Por qué?', 'opinion'],
      ['¿Cuál es tu fiesta favorita y cómo se celebra en tu país?', 'present'],
      ['¿Qué hacías los fines de semana cuando tenías diez años?', 'imperfect'],
      ['¿Cómo sería tu fin de semana ideal?', 'conditional']
    ]},
    { id: 'C', name: 'The world around us', qs: [
      ['Describe tu ciudad o tu barrio.', 'present'],
      ['¿Qué se puede hacer en tu región para los jóvenes?', 'present'],
      ['¿Qué haces para proteger el medio ambiente?', 'present'],
      ['¿Cómo ha cambiado tu ciudad en los últimos años?', 'perfect'],
      ['¿Qué tiempo hacía cuando fuiste de vacaciones?', 'imperfect'],
      ['¿Prefieres vivir en el campo o en la ciudad? ¿Por qué?', 'opinion'],
      ['¿Qué deberíamos hacer para reducir la contaminación?', 'conditional'],
      ['¿Cómo será tu ciudad dentro de veinte años?', 'future']
    ]},
    { id: 'D', name: 'The world of work', qs: [
      ['¿Tienes un trabajo a tiempo parcial? ¿Te gustaría tener uno?', 'conditional'],
      ['¿Qué quieres hacer después del instituto?', 'future'],
      ['¿Qué trabajo te gustaría hacer en el futuro y por qué?', 'conditional'],
      ['¿Has hecho prácticas laborales? ¿Cómo fueron?', 'preterite'],
      ['¿Es importante aprender idiomas para el trabajo? ¿Por qué?', 'opinion'],
      ['¿Qué querías ser cuando eras pequeño/a?', 'imperfect'],
      ['¿Prefieres trabajar en equipo o solo/a?', 'opinion'],
      ['¿Qué harás si no apruebas un examen?', 'future']
    ]},
    { id: 'E', name: 'The international world', qs: [
      ['¿Adónde fuiste de vacaciones el año pasado?', 'preterite'],
      ['¿Prefieres viajar en avión o en tren? ¿Por qué?', 'opinion'],
      ['¿Qué país te gustaría visitar y por qué?', 'conditional'],
      ['¿Qué sabes de la cultura de un país hispanohablante?', 'present'],
      ['¿Usas mucho las redes sociales? ¿Son peligrosas?', 'opinion'],
      ['¿Cómo eran las vacaciones con tu familia cuando eras niño/a?', 'imperfect'],
      ['¿Qué harás el próximo verano?', 'future'],
      ['¿Es importante el turismo para un país? ¿Por qué?', 'opinion']
    ]}
  ],
  roleplays: [
    { t: 'At a hotel reception', tasks: ['Say you have a reservation and give your name.', 'Say how many nights you are staying.', 'Ask what time breakfast is.', 'Say what you did today.', 'Ask a question about the town.'] },
    { t: 'Buying train tickets', tasks: ['Say where you want to go.', 'Say whether you want a single or return ticket.', 'Ask what time the next train leaves.', 'Say why you are travelling.', 'Ask how long the journey takes.'] },
    { t: 'At a restaurant', tasks: ['Ask for a table for three.', 'Order a main course and a drink.', 'Say you are allergic to something.', 'Say what you ate yesterday.', 'Ask for the bill.'] },
    { t: 'Talking to an exchange partner', tasks: ['Greet them and say how you are.', 'Describe your house.', 'Say what you did last weekend.', 'Suggest an activity for tomorrow.', 'Ask what they like to eat.'] },
    { t: 'Phoning about a part-time job', tasks: ['Say which job you are calling about.', 'Give your age and say what you study.', 'Say what experience you have.', 'Ask what the hours are.', 'Say when you can start.'] },
    { t: 'At the doctor’s', tasks: ['Say what hurts.', 'Say how long you have felt ill.', 'Say what you ate or did yesterday.', 'Ask if you need medicine.', 'Ask if you can go to school tomorrow.'] }
  ],
  connectives: ['además', 'sin embargo', 'aunque', 'por eso', 'porque', 'ya que', 'por lo tanto', 'por un lado', 'por otro lado', 'en cambio', 'a pesar de', 'también', 'luego', 'después', 'finalmente'],
  opinions: ['en mi opinión', 'creo que', 'pienso que', 'me parece', 'me encanta', 'me gusta', 'no me gusta', 'odio', 'prefiero', 'lo que más me gusta', 'a mi parecer', 'me chifla', 'no soporto']
};
