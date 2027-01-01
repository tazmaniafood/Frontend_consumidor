/* Habla costeño: el cuadro del mosaico que va pasando palabras, una por una.
   Cambia solo mientras está a la vista; se detiene con el mouse encima, con el botón de pausa o si
   la persona la pasa a mano (flechas o dedo), y al rato sigue.
   Para sumar una palabra, agrega una línea en su grupo:
   [palabra, qué significa, ejemplo, what it means, the example in English]
   En inglés el ejemplo sale en costeño y debajo su traducción. */
(() => {
  const caja = document.getElementById('dicho'); if (!caja) return;
  const en = document.documentElement.lang === 'en', quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GRUPOS = [
    { es: 'Pa’ hablar', en: 'Talking', p: [
      ['Filo', 'Hambre, pero de la brava: la que no espera.', 'Tengo un filo que no veo.', 'Hunger, the serious kind that won’t wait.', 'I’m so hungry I can’t see straight.'],
      ['¡Eche!', 'Sirve para todo: sorpresa, alegría o reclamo. El tono dice cuál.', '¡Eche, y tú cuándo llegaste!', 'Works for surprise, joy or complaint. The tone tells you which.', 'Whoa, when did you get here!'],
      ['Rebosao', 'Tan lleno que se sale del plato. Así servimos.', 'Sírvemelo bien rebosao.', 'So full it spills over the plate. That’s how we serve.', 'Pile it up till it spills over.'],
      ['Cule', 'Va antes de algo para decir que es grande o muchísimo.', '¡Cule filo el que traigo!', 'Goes before a word to make it huge.', 'I’m carrying one massive hunger!'],
      ['El parche', 'Tu grupo de amigos, el de siempre. También el plan con ellos.', 'Hoy el parche come pizza.', 'Your crew, the usual suspects. Also the plan you make with them.', 'Tonight the crew is having pizza.'],
      ['Mi llave', 'Amigo de confianza, de los que abren cualquier puerta.', 'Epa, mi llave, ¿qué más?', 'A trusted friend. Literally “my key”.', 'Hey, my friend, what’s up?'],
      ['Ajá', 'El comodín de la Costa: saluda, pregunta, confirma o apura.', 'Ajá, ¿y entonces?', 'The coast’s wild card: hello, yes, go on or hurry up.', 'So… what’s the word?'],
      ['¡Erda!', 'Asombro puro, cuando algo te agarra fuera de base.', '¡Erda, qué calor!', 'Pure amazement, when something catches you off guard.', 'Wow, it’s hot!'],
      ['¡Uepa!', 'Grito de alegría. Sale solo cuando suena la música.', '¡Uepa je, llegó el Carnaval!', 'A shout of joy. It slips out when the music starts.', 'Woo-hoo, Carnival is here!'],
      ['¡Ay, ombe!', 'Suspiro de sentimiento, famoso por el vallenato.', '¡Ay, ombe, qué recuerdos!', 'A heartfelt sigh, made famous by vallenato songs.', 'Oh man, the memories!'],
      ['Vaina', 'Cualquier cosa, asunto o problema que no tiene otro nombre.', 'Pásame la vaina esa.', 'Any thing, matter or problem. Our “thingamajig”.', 'Hand me that thing.'],
      ['Bacano', 'Muy bueno, muy agradable. Sirve para gente, planes y cosas.', 'Ese plan está bacano.', 'Really cool. For people, plans and things.', 'That plan sounds great.'],
      ['Harto', 'Mucho, en buena cantidad.', 'Échale harta salsa.', 'Plenty, a generous amount.', 'Put lots of sauce on it.'],
      ['Pelao', 'Niño o muchacho. También el que anda sin plata.', 'Los pelaos están jugando afuera.', 'A kid or a young guy. Also someone who’s broke.', 'The kids are playing outside.'],
      ['Mi cuadro', 'Amigo cercano, casi socio de vida.', 'Ese es mi cuadro desde el colegio.', 'A close friend, practically a partner in life.', 'He’s been my buddy since school.'],
      ['Compae', 'Compadre, dicho de corrido. Trato de confianza y respeto.', 'Siéntese, compae.', 'Short for compadre. Warm, respectful and familiar.', 'Have a seat, my friend.'],
      ['Mamar gallo', 'Bromear, tomar del pelo sin mala intención.', 'No me mames gallo, di la verdad.', 'To joke around or pull someone’s leg, no harm meant.', 'Stop kidding, tell me the truth.'],
      ['Mamagallista', 'El que vive echando chistes y no toma nada en serio.', 'Mi tío es el más mamagallista.', 'The one who’s always joking and takes nothing seriously.', 'My uncle is the biggest joker.'],
      ['Firme', 'Listo, de acuerdo, cuenta conmigo.', '—¿Vamos? —Firme.', 'Deal, I’m in, count on me.', '“Shall we?” “I’m in.”'],
      ['De una', 'Ya mismo, sin pensarlo dos veces.', '¿Pizza? ¡De una!', 'Right away, no second thoughts.', 'Pizza? Absolutely, now!'],
      ['Al pelo', 'Perfecto, justo como debía quedar.', 'La comida quedó al pelo.', 'Perfect, exactly as it should be.', 'The food came out just right.'],
      ['Dar papaya', 'Ponerte en una situación donde es fácil que se aprovechen.', 'No des papaya, guarda el celular.', 'To make yourself an easy target. Literally “to give papaya”.', 'Don’t ask for it, put your phone away.'],
      ['¡Qué barro!', 'Qué mala jugada o qué vergüenza.', 'Se fue sin despedirse, ¡qué barro!', 'What a bad move, or how embarrassing.', 'He left without a goodbye. Not cool!'],
      ['Pereque', 'Molestia, lata. Se “pone” pereque.', 'Deja de poner pereque.', 'A nuisance or a hassle.', 'Stop being a pain.'],
      ['Bochinche', 'Chisme con ruido: todo el barrio se entera.', 'En la esquina hay un bochinche.', 'Loud gossip, the kind the whole block hears.', 'There’s some juicy drama on the corner.'],
      ['Aguaje', 'Pura apariencia, mucho anuncio y poca cosa.', 'Eso es puro aguaje.', 'All show: big talk, little behind it.', 'That’s all talk.'],
      ['Pantallero', 'El que hace las cosas para que lo vean.', 'Llegó de gafas de noche, el pantallero.', 'A show-off who does things just to be seen.', 'He came in sunglasses at night, the show-off.'],
      ['Pechiche', 'Mimo, cariño de más. Al consentido le dicen pechichón.', 'Ese niño tiene mucho pechiche.', 'Pampering, extra affection. A spoiled one is a pechichón.', 'That child gets a lot of pampering.'],
      ['Espelucao', 'Despeinado, con el pelo para todos lados.', 'Me levanté todo espelucao.', 'With messy hair going every direction.', 'I woke up with crazy hair.'],
      ['Maluco', 'Feo, desagradable, o que te sientes mal.', 'Ese olor está maluco.', 'Nasty or unpleasant. Also feeling unwell.', 'That smell is nasty.'],
      ['Seño', 'La profesora. También un saludo amable a una señora.', 'La seño dejó tarea.', 'The schoolteacher. Also a kind way to address a lady.', 'The teacher gave us homework.'],
      ['Niña', 'Va antes del nombre de una señora mayor, con cariño y respeto.', 'La niña Carmen hace los mejores fritos.', 'Used before an older lady’s name, with love and respect.', 'Miss Carmen makes the best fritters.'],
      ['Cachaco', 'Para el costeño, el que viene del interior del país.', 'El cachaco ya baila champeta.', 'What we call anyone from inland Colombia.', 'The inland guy already dances champeta.'],
    ] },
    { es: 'Pa’ comer', en: 'Eating', p: [
      ['Suero', 'Crema de leche fermentada, salada y un poquito ácida. Va con todo.', 'Yuca con suero y ya.', 'Salty, slightly tangy fermented cream. Goes with everything.', 'Yuca with suero, that’s all you need.'],
      ['Queso costeño', 'Queso blanco, firme y bien salado. Se ralla o se fríe.', 'Rállale queso costeño encima.', 'Firm, white, very salty cheese. Grated or fried.', 'Grate some queso costeño on top.'],
      ['Arepa de huevo', 'Arepa de maíz frita dos veces, con un huevo adentro.', 'Dos arepas de huevo pa’ desayunar.', 'A twice-fried corn arepa with a whole egg inside.', 'Two egg arepas for breakfast.'],
      ['Carimañola', 'Masa de yuca frita, rellena de queso o carne.', 'La carimañola se come caliente.', 'Fried yuca dough stuffed with cheese or meat.', 'You eat a carimañola hot.'],
      ['Butifarra', 'Salchicha corta y redonda, famosa en Soledad. Se come con limón y bollo.', '¡Butifarra, buti, buti!', 'A short, round sausage from Soledad, eaten with lime and bollo.', 'The street seller’s call: “Butifarra, buti, buti!”'],
      ['Bollo', 'Masa de maíz o yuca cocida, envuelta en hojas.', 'Queso con bollo limpio.', 'Corn or yuca dough boiled in leaves.', 'Cheese with plain corn bollo.'],
      ['Patacón', 'Plátano verde frito, aplastado y vuelto a freír.', 'El pescado va con patacón.', 'Green plantain, fried, smashed and fried again.', 'Fish comes with patacón.'],
      ['Fritos', 'Todo lo que sale del caldero: arepas, carimañolas, empanadas.', 'Vamos a la mesa de fritos.', 'Anything out of the hot oil: arepas, carimañolas, empanadas.', 'Let’s hit the fritter stand.'],
      ['Mote de queso', 'Sopa espesa de ñame con queso costeño.', 'En Semana Santa hay mote de queso.', 'A thick soup of ñame root and coastal cheese.', 'Holy Week means mote de queso.'],
      ['Sancocho', 'Sopa grande de carne, yuca, plátano y ñame. Se hace para muchos.', 'El domingo hay sancocho en el patio.', 'A big soup of meat, yuca, plantain and ñame, made for a crowd.', 'Sunday there’s sancocho in the backyard.'],
      ['Cayeye', 'Puré de guineo verde con queso. Desayuno del Magdalena.', 'Un cayeye con bastante queso.', 'Mashed green banana with cheese, a Magdalena breakfast.', 'One cayeye with plenty of cheese.'],
      ['Arroz con coco', 'Arroz cocinado en leche de coco, dulce o salado.', 'Mojarra con arroz con coco.', 'Rice cooked in coconut milk, sweet or savory.', 'Fried fish with coconut rice.'],
      ['Arroz de lisa', 'Arroz con pescado lisa, clásico de Barranquilla.', 'El arroz de lisa se sirve en hoja de bijao.', 'Rice with mullet fish, a Barranquilla classic.', 'It’s served on a bijao leaf.'],
      ['Friche', 'Chivo guisado y frito, plato del pueblo wayuu en La Guajira.', 'En La Guajira se come friche.', 'Stewed and fried goat, from the Wayuu people of La Guajira.', 'In La Guajira you eat friche.'],
      ['Quibbe', 'Bola frita de trigo y carne. Llegó con los árabes y se quedó.', 'Un quibbe con limón.', 'Fried wheat and meat bite. It came with Arab families and stayed.', 'One quibbe with lime.'],
      ['Desgranao', 'Carnes picadas con bollo, lechuga, queso, salsas y papa ripio.', 'Un desgranao mixto pa’ los dos.', 'Chopped meats with bollo, lettuce, cheese, sauces and potato sticks.', 'One mixed desgranao for the two of us.'],
      ['Papa ripio', 'Papita frita en hilos, crocante. Va de última, encima.', 'Con bastante papa ripio.', 'Crunchy shoestring potato sticks. They go on last, on top.', 'With lots of papa ripio.'],
      ['Ñame', 'Raíz blanca y suave, base de sopas y motes.', 'Ese ñame está blandito.', 'A soft, white root, the base of our soups.', 'That ñame is nice and soft.'],
      ['Guandú', 'Grano pequeño que se vuelve sopa o arroz, sobre todo en Carnaval.', 'Sopa de guandú con carne salá.', 'Pigeon peas, for soup or rice, above all at Carnival.', 'Pigeon pea soup with salted beef.'],
      ['Ahuyama', 'Calabaza anaranjada que espesa y endulza la sopa.', 'Échale ahuyama al sancocho.', 'Orange squash that thickens and sweetens soup.', 'Add squash to the sancocho.'],
      ['Bocadillo', 'Dulce firme de guayaba. Con queso es otra cosa.', 'Borde de bocadillo, por favor.', 'Firm guava paste. With cheese it’s another level.', 'Guava-stuffed crust, please.'],
      ['Enyucado', 'Torta de yuca con coco, queso y anís.', 'Un pedazo de enyucado con café.', 'Yuca cake with coconut, cheese and anise.', 'A slice of enyucado with coffee.'],
      ['Cocada', 'Dulce de coco rallado con azúcar o panela.', 'Cocadas del Portal de los Dulces.', 'Grated coconut candy with sugar or panela.', 'Cocadas from Cartagena’s Portal de los Dulces.'],
      ['Alegría', 'Bola dulce de millo, coco y panela que venden las palenqueras.', '¡Alegrías con coco y anís!', 'A sweet ball of millet, coconut and panela. The name means “joy”.', 'Joy, with coconut and anise!'],
      ['Raspao', 'Hielo raspado con sirope de colores y leche condensada.', 'Un raspao de tamarindo.', 'Shaved ice with colorful syrup and condensed milk.', 'One tamarind raspao.'],
      ['Boli', 'Jugo congelado en una bolsita larga.', 'Se vende boli a la vuelta.', 'Frozen juice in a long little bag.', 'They sell bolis around the corner.'],
      ['Corozo', 'Fruta roja, pequeña y ácida. Su jugo es puro Caribe.', 'Jugo de corozo bien frío.', 'A small, tart red palm fruit. Its juice is pure Caribbean.', 'Ice-cold corozo juice.'],
      ['Guarapo', 'Agua de panela fría con limón.', 'Un guarapo pa’ este calor.', 'Cold panela water with lime.', 'A guarapo to beat this heat.'],
      ['Peto', 'Bebida caliente de maíz blanco, leche y canela.', 'Ahí viene el del peto.', 'A warm drink of white corn, milk and cinnamon.', 'Here comes the peto man.'],
      ['Tinto', 'Café negro, pequeño y a toda hora. No es vino.', '¿Te provoca un tinto?', 'A small black coffee, any time of day. Not wine.', 'Care for a coffee?'],
      ['La ñapa', 'Lo que te dan de más, gratis y con cariño.', 'Deme la ñapa, vecino.', 'The little extra you get for free.', 'Throw in a little extra, neighbor.'],
    ] },
    { es: 'Pa’ gozar', en: 'Partying', p: [
      ['Picó', 'Equipo de sonido gigante, pintado a mano, que pone a bailar a la cuadra.', 'Prende el picó.', 'A giant, hand-painted sound system that gets the block dancing.', 'Turn on the picó.'],
      ['Verbena', 'Fiesta popular en la calle, con picó y cerveza fría.', 'Esta noche hay verbena.', 'A street party with a picó and cold beer.', 'There’s a street party tonight.'],
      ['Champeta', 'Música y baile de Cartagena, con raíz africana y mucha cadera.', 'Ponme una champeta.', 'Music and dance from Cartagena, African at the root, all hips.', 'Play me a champeta.'],
      ['Cumbia', 'El baile madre: tambores, gaita y velas encendidas.', 'La cumbia se baila arrastrando el pie.', 'The mother dance: drums, gaita flutes and lit candles.', 'You dance cumbia dragging your foot.'],
      ['Vallenato', 'Historias cantadas con acordeón, caja y guacharaca.', 'Un vallenato viejo, de los buenos.', 'Stories sung over accordion, drum and guacharaca.', 'An old vallenato, one of the good ones.'],
      ['Mapalé', 'Baile rapidísimo de tambor, heredado de África.', 'Nadie aguanta un mapalé completo.', 'A lightning-fast drum dance inherited from Africa.', 'Nobody lasts a whole mapalé.'],
      ['Guacharaca', 'Instrumento de caña que se raspa y lleva el ritmo.', 'Dale a esa guacharaca.', 'A ridged cane you scrape to keep the beat.', 'Get that guacharaca going.'],
      ['Flauta de millo', 'Flauta corta de caña, la voz de la cumbia barranquillera.', 'Suena el millo y todos bailan.', 'A short cane flute, the voice of Barranquilla’s cumbia.', 'The millo plays and everyone dances.'],
      ['Papayera', 'Banda de vientos y tambores que llega a alegrar cualquier fiesta.', 'Contrataron papayera pa’l cumpleaños.', 'A brass-and-drum band that livens up any party.', 'They hired a papayera for the birthday.'],
      ['Parranda', 'Reunión larga con vallenato en vivo, comida y cuentos.', 'La parranda amaneció.', 'A long get-together with live vallenato, food and stories.', 'The party went till sunrise.'],
      ['Fandango', 'Fiesta de banda donde se baila en rueda con velas.', 'Hay fandango en la plaza.', 'A brass band night, dancing in a circle with candles.', 'There’s a fandango in the square.'],
      ['Marimonda', 'Disfraz burlón del Carnaval: nariz larga, orejas grandes.', 'Me disfrazo de marimonda.', 'Carnival’s cheekiest costume: long nose, huge ears.', 'I’m dressing up as a marimonda.'],
      ['Monocuco', 'Disfraz de capucha y antifaz: nadie sabe quién es.', '¿Quién será ese monocuco?', 'A hooded, masked costume, so nobody knows who you are.', 'I wonder who that monocuco is.'],
      ['Garabato', 'Danza de Carnaval donde la vida le gana a la muerte.', 'Hoy baila el garabato.', 'A Carnival dance where life beats death.', 'The garabato dances today.'],
      ['Congo', 'Danza antigua del Carnaval, con turbante alto lleno de flores.', 'Ahí vienen los congos.', 'One of Carnival’s oldest dances, with tall flowered turbans.', 'Here come the congos.'],
      ['Joselito', 'Personaje que “muere” el martes de Carnaval. Todos lo lloran en broma.', 'Se murió Joselito, se acabó la fiesta.', 'He “dies” on Carnival Tuesday and everyone mock-mourns him.', 'Joselito died, party’s over.'],
      ['Batalla de Flores', 'El gran desfile que abre el Carnaval de Barranquilla.', 'Vamos a ver la Batalla de Flores.', 'The big parade that opens Barranquilla’s Carnival.', 'Let’s go see the Battle of Flowers.'],
      ['Maicena', 'Harina blanca que se tira en Carnaval. Nadie se salva.', 'Me llenaron de maicena.', 'White cornstarch thrown at Carnival. No one escapes.', 'They covered me in cornstarch.'],
      ['Recocha', 'Desorden sabroso entre amigos.', 'Se formó la recocha.', 'Happy chaos among friends.', 'And the fun broke loose.'],
      ['Gozadera', 'Cuando todo el mundo la está pasando bueno al tiempo.', '¡Qué gozadera la de anoche!', 'When everybody is having a great time at once.', 'What a blast last night!'],
    ] },
    { es: 'Casa y calle', en: 'Home and street', p: [
      ['Terraza', 'El frente de la casa, donde se saca la silla y se conversa.', 'Estamos en la terraza tomando fresco.', 'The front porch, where chairs come out and people talk.', 'We’re on the porch, enjoying the breeze.'],
      ['Pretil', 'Murito bajo al frente de la casa. También es asiento.', 'Siéntate en el pretil.', 'The low wall in front of the house. Also a seat.', 'Have a seat on the wall.'],
      ['Bordillo', 'El borde de la acera.', 'Espérame en el bordillo.', 'The curb of the sidewalk.', 'Wait for me at the curb.'],
      ['Mecedor', 'Silla que se mece, dueña de las tardes.', 'El abuelo está en su mecedor.', 'A rocking chair, queen of the afternoon.', 'Grandpa is in his rocking chair.'],
      ['Abanico', 'El ventilador. Sin él no hay siesta.', 'Prende el abanico.', 'The electric fan. No nap without it.', 'Turn on the fan.'],
      ['Palo', 'Cualquier árbol, sobre todo el que da fruta o sombra.', 'Bajo el palo de mango.', 'Any tree, above all one that gives fruit or shade.', 'Under the mango tree.'],
      ['Totuma', 'Vasija hecha con la fruta seca del totumo.', 'El guarapo sabe mejor en totuma.', 'A bowl made from a dried calabash fruit.', 'Guarapo tastes better from a totuma.'],
      ['Mochila', 'Bolso tejido a mano por los pueblos arhuaco y wayuu.', 'Lleva todo en la mochila.', 'A bag handwoven by the Arhuaco and Wayuu peoples.', 'She carries everything in her mochila.'],
      ['Sombrero vueltiao', 'Sombrero de caña flecha, tejido por el pueblo zenú. Símbolo de Colombia.', 'Ponte el vueltiao.', 'A woven cane hat by the Zenú people, a symbol of Colombia.', 'Put on your vueltiao.'],
      ['Abarcas', 'Sandalias de cuero, frescas y pa’ toda la vida.', 'Anda en abarcas.', 'Leather sandals, cool and made to last.', 'He goes around in abarcas.'],
      ['La tienda', 'El negocio de la esquina: se compra, se fía y se conversa.', 'Ve a la tienda por hielo.', 'The corner store, where you shop, run a tab and chat.', 'Go get ice at the corner store.'],
      ['Fiao', 'Llevar hoy y pagar después, de palabra.', 'Hoy no se fía, mañana sí.', 'Take it today, pay later, on your word.', 'No credit today. Tomorrow, yes.'],
      ['Mandao', 'Un encargo rápido, casi siempre a la tienda.', 'Hazme un mandao.', 'A quick errand, almost always to the store.', 'Run an errand for me.'],
      ['Palenquera', 'Mujer de San Basilio de Palenque que vende frutas y dulces.', 'La palenquera viene con su ponchera.', 'A woman from San Basilio de Palenque who sells fruit and sweets.', 'Here comes the palenquera with her basin.'],
      ['Bola de trapo', 'Fútbol de calle con una pelota hecha de tela.', 'Cerraron la calle pa’ jugar bola de trapo.', 'Street soccer with a ball made of rags.', 'They closed the street to play.'],
      ['Arroyo', 'Río que se arma en la calle cuando llueve duro en Barranquilla.', 'No cruces, que bajó el arroyo.', 'A river that forms in the streets when it pours in Barranquilla.', 'Don’t cross, the street’s a river.'],
    ] },
  ];
  const DURA = 6500; /* milisegundos que se queda cada palabra */
  /* las primeras seis van en orden; después se turnan los grupos, para que no salgan veinte comidas seguidas */
  const colas = GRUPOS.map(g => [...g.p]), T = colas[0].splice(0, 6);
  while (colas.some(c => c.length)) colas.forEach(c => { if (c.length) T.push(c.shift()); });
  const seguro = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const vista = caja.querySelector('.dicho__vista'), cuenta = caja.querySelector('.dicho__n'), barra = caja.querySelector('.dicho__barra'), pausa = caja.querySelector('[data-d="0"]');
  const hoja = p => `<div class="dicho__hoja"><p class="plana dicho__p" lang="es">${seguro(p[0])}</p><p>${seguro(p[en ? 3 : 1])}</p><p class="dicho__ej"><q lang="es">${seguro(p[2])}</q>${en ? ` <small>${seguro(p[4])}</small>` : ''}</p></div>`;
  let i = 0, aLaVista = false, encima = false, parado = quieto, reloj = null;
  const pinta = () => { cuenta.textContent = (i + 1) + ' / ' + T.length; };
  function ir(d) {
    i = (i + d + T.length) % T.length; const vieja = vista.lastElementChild; vista.insertAdjacentHTML('beforeend', hoja(T[i])); const nueva = vista.lastElementChild; pinta();
    [...vista.children].slice(0, -2).forEach(x => x.remove());
    if (quieto) return vieja.remove();
    const s = Math.sign(d), e = { duration: 480, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)', fill: 'both' };
    vieja.setAttribute('aria-hidden', 'true'); vieja.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-45 * s}%)`, opacity: 0 }], { ...e, duration: 300 }).onfinish = () => vieja.remove();
    nueva.animate([{ transform: `translateX(${60 * s}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], e);
  }
  /* la rayita de abajo es el reloj: cuando se llena, pasa la palabra */
  function anda() {
    const va = aLaVista && !encima && !parado && !document.hidden;
    caja.classList.toggle('parado', parado); pausa.setAttribute('aria-label', parado ? (en ? 'Play' : 'Seguir') : (en ? 'Pause' : 'Pausar'));
    if (quieto && parado) return void reloj?.cancel();
    if (!reloj || reloj.playState === 'finished' || reloj.playState === 'idle') { if (!va) return; reloj = barra.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: DURA, easing: 'linear' }); reloj.onfinish = () => { ir(1); anda(); }; return; }
    va ? reloj.play() : reloj.pause();
  }
  const aMano = d => { reloj?.cancel(); reloj = null; ir(d); anda(); };
  caja.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d; if (d) aMano(d); else { parado = !parado; anda(); } });
  caja.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { encima = true; anda(); } }); caja.addEventListener('pointerleave', () => { encima = false; anda(); });
  let x0 = 0, y0 = 0;
  caja.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  caja.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = x0 - t.clientX; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(y0 - t.clientY) * 1.4) aMano(Math.sign(dx)); }, { passive: true });
  document.addEventListener('visibilitychange', anda);
  new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; anda(); }, { threshold: 0.5 }).observe(caja);
  /* el cuadro mide lo que pida la palabra más larga: así nada brinca al pasar */
  function mide() {
    const m = document.createElement('div'); m.className = 'dicho__mide'; m.innerHTML = T.map(hoja).join(''); vista.append(m);
    const h = Math.max(...[...m.children].map(x => x.offsetHeight)); m.remove(); vista.style.minHeight = Math.ceil(h) + 'px';
  }
  vista.innerHTML = hoja(T[0]); pinta(); mide(); document.fonts?.ready.then(mide);
  let an = innerWidth; addEventListener('resize', () => { if (innerWidth !== an) { an = innerWidth; mide(); } });
})();
