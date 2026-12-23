/** Elenco dei giochi: nomi, giocatori, opzioni e regole mostrate nell'app. */
import { asso, dubito, otto, presidente } from './veloci';
import { blackjack } from './blackjack';
import { bridge } from './bridge';
import { cuori } from './cuori';
import { gin } from './gin';
import { machiavelli } from './machiavelli';
import { poker } from './poker';
import { burraco, pinnacolo, scala40 } from './rummy';
import type { Game } from './types';

export interface Opt { id: string; label: string; values: [number, string][]; def: number }
export interface Info { id: string; name: string; /** seme della famiglia: 1 combinazione, 0 veloci, 2 strategia, 3 solitari */ suit: number; players: number[]; def: number; opts: Opt[]; blurb: string; rules: string[]; game?: Game; mine?: boolean }
export const FAMILIES: Record<number, string> = { 1: 'Combinazione e scala', 0: 'Veloci e di gruppo', 2: 'Strategia', 3: 'Solitari' };
const upTo = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const pts = (label: string, v: number[], def: number): Opt => ({ id: 'punti', label, values: v.map((x) => [x, String(x)]), def });

export const CATALOG: Info[] = [
  { id: 'scala40', name: 'Scala 40', suit: 1, players: upTo(2, 6), def: 3, game: scala40, opts: [pts('Si esce a', [101, 201], 101)], blurb: 'Apri con almeno 40 punti e resta senza carte prima degli altri.', rules: [
    'Due mazzi con quattro jolly, 13 carte a testa. A ogni turno peschi una carta, cali se vuoi e scarti.',
    'Valgono tris e poker con semi diversi e scale dello stesso seme, da tre carte in su. In ogni combinazione può esserci un solo jolly.',
    'Per aprire servono almeno 40 punti calati nello stesso turno: figure 10, asso 11 (1 se sta prima del 2), jolly il valore della carta sostituita.',
    'Dopo l’apertura puoi attaccare carte a ogni combinazione sul tavolo, prendere lo scarto se lo usi subito e prendere un jolly mettendo al suo posto la carta vera.',
    'Prima di aprire non puoi prendere lo scarto, né scartare un jolly o una carta che si attacca.',
    'Chi finisce le carte con lo scarto chiude. Gli altri sommano le carte in mano: jolly 25, assi 11, figure 10. Chi raggiunge la soglia esce, vince l’ultimo rimasto.'] },
  { id: 'burraco', name: 'Burraco', suit: 1, players: [2, 3, 4], def: 4, game: burraco, opts: [pts('Si vince a', [505, 1005, 2005], 1005)], blurb: 'A coppie, con pozzetti e combinazioni di almeno sette carte.', rules: [
    'Due mazzi con quattro jolly, 11 carte a testa e due pozzetti. In quattro giochi in coppia con Bruno.',
    'Peschi una carta oppure prendi tutto il pozzo. Poi cali, attacchi alle combinazioni della tua squadra e scarti.',
    'Valgono gruppi di carte uguali e scale dello stesso seme, da tre carte in su. Jolly e 2 sono matte, al massimo una per combinazione; un 2 al suo posto nella scala del suo seme conta come carta naturale.',
    'Chi finisce le carte prende il pozzetto. Per chiudere servono il pozzetto preso, un burraco e uno scarto che non sia una matta.',
    'Burraco: almeno sette carte. Pulito 200 punti, semipulito 150 (sette carte naturali di fila più la matta), sporco 100. Chiusura +100, pozzetto non preso −100.',
    'Carte: jolly 30, 2 20, asso 15, dal re all’8 10, dal 7 al 3 5. Quelle rimaste in mano si sottraggono.',
    'In tre il primo che finisce le carte prende il pozzetto da 18 e gioca da solo; gli altri due diventano soci. La mano finisce anche quando si esaurisce il mazzo.'] },
  { id: 'machiavelli', name: 'Machiavelli', suit: 1, players: upTo(2, 5), def: 3, game: machiavelli, opts: [], blurb: 'Il tavolo è di tutti: scomponi e ricomponi i gruppi per calare le tue carte.', rules: [
    'Due mazzi senza jolly, 13 carte a testa. Vince chi finisce le carte.',
    'Valgono tris e poker con semi diversi e scale dello stesso seme, da tre carte in su. L’asso sta prima del 2 o dopo il re.',
    'Al tuo turno cali almeno una carta oppure ne peschi una e passi.',
    'Puoi spostare liberamente le carte già sul tavolo: alla conferma ogni gruppo deve essere valido e nessuna carta del tavolo può finire in mano.',
    'Scegli una o più carte, dalla mano o dal tavolo, e tocca «Unisci qui» sul gruppo di destinazione, oppure «Nuovo gruppo». «Annulla turno» rimette tutto com’era.',
    'Se il mazzo finisce e nessuno può calare, vince chi ha meno carte.'] },
  { id: 'pinnacolo', name: 'Pinnacolo', suit: 1, players: [2, 3, 4], def: 4, game: pinnacolo, opts: [pts('Si vince a', [500, 1000, 1500], 1000)], blurb: 'Parente del Burraco: contano le scale pulite e i gruppi di carte uguali.', rules: [
    'Due mazzi con quattro jolly: 15 carte a testa in due, 13 in tre o quattro. In quattro giochi in coppia con Bruno.',
    'Peschi una carta oppure prendi tutto il pozzo, ma solo se usi subito l’ultima carta scartata.',
    'Valgono gruppi di carte uguali e scale dello stesso seme, da tre carte in su. Sono matte i jolly e i 2 neri, al massimo una per combinazione.',
    'Carte: jolly 30, 2 nero 20, asso 15, dal re al 7 10, le altre 5.',
    'Valgono doppio le scale senza matte da sei carte in su e i gruppi senza matte da quattro in su. La pinnacola, scala dall’asso all’asso senza matte, aggiunge 500 punti.',
    'Chiudere vale 100 punti. Le carte in mano si sottraggono, e contano doppio se la squadra non ha calato nulla.',
    'Le regole del Pinnacolo cambiano da zona a zona: questa versione unisce le più diffuse; il premio ai gruppi e quello della pinnacola sono scelte di questa app.'] },
  { id: 'gin', name: 'Gin Rummy', suit: 1, players: [2], def: 2, game: gin, mine: true, opts: [pts('Si vince a', [50, 100], 100)], blurb: 'Duello rapido: riduci i punti scoperti e bussa al momento giusto.', rules: [
    'Un mazzo, 10 carte a testa. Peschi dal mazzo o dagli scarti e scarti una carta; le combinazioni restano in mano.',
    'Valgono tris, poker e scale dello stesso seme. L’asso è basso e vale 1, le figure 10.',
    'Puoi bussare quando le carte fuori combinazione valgono al massimo 10 punti. L’altro attacca le sue carte alle tue combinazioni.',
    'Chi bussa segna la differenza. Se l’avversario ha gli stessi punti o meno, segna lui la differenza più 25.',
    'Con zero punti scoperti è gin: 25 punti in più e l’altro non può attaccare. Se nel mazzo restano due carte la mano è nulla.'] },

  { id: 'dubito', name: 'Dubito', suit: 0, players: upTo(3, 8), def: 4, game: dubito, opts: [], blurb: 'Dichiara, bluffa, smaschera. Vince chi si libera di tutte le carte.', rules: [
    'Si distribuisce tutto il mazzo (due mazzi da sei giocatori in su).',
    'Chi inizia gioca coperte da una a quattro carte e dichiara un valore, vero o falso. Gli altri a turno aggiungono carte dichiarando lo stesso valore, oppure dubitano.',
    'Se dubiti si scoprono le ultime carte giocate. Se c’era una bugia, chi l’ha detta raccoglie tutto e riparti tu; se era vero raccogli tu.',
    'Chi ha in mano quattro carte uguali le elimina subito.',
    'Quando un giocatore finisce le carte, il successivo deve dubitare: se la dichiarazione era vera, ha vinto.'] },
  { id: 'presidente', name: 'Presidente', suit: 0, players: upTo(4, 7), def: 4, game: presidente, opts: [{ id: 'mani', label: 'Mani', values: [[3, '3'], [5, '5'], [8, '8']], def: 5 }], blurb: 'Liberati in fretta delle carte: chi finisce prima comanda la mano dopo.', rules: [
    'Si distribuisce tutto il mazzo. Il 3 è la carta più bassa, il 2 la più alta. Nella prima mano comincia chi ha il 3♣, con la carta che vuole.',
    'Chi è di mano gioca una o più carte uguali. Gli altri rispondono con lo stesso numero di carte, di valore più alto, oppure passano fino alla fine della presa.',
    'Quando tutti passano, o esce un 2, chi ha giocato per ultimo riparte.',
    'Il primo che finisce è Presidente, l’ultimo Servo. Nella mano dopo il Servo cede le due carte più alte al Presidente, che ne restituisce due a scelta; Vice e Viceservo ne scambiano una.',
    'Il Presidente segna 2 punti, il Vicepresidente 1.'] },
  { id: 'otto', name: '8 Americano', suit: 0, players: upTo(2, 6), def: 4, game: otto, opts: [pts('Fine partita a', [100, 200], 100)], blurb: 'Rispondi per seme o valore; assi, 2 e 8 cambiano le carte in tavola.', rules: [
    'Sette carte a testa. Giochi una carta dello stesso seme o dello stesso valore di quella scoperta.',
    'L’8 si gioca sempre e cambia il seme. Il 2 fa pescare due carte e saltare il turno, ma si può rispondere con un altro 2 e il conto sale. L’asso inverte il giro; in due fa giocare di nuovo.',
    'Se non puoi o non vuoi giocare peschi una carta, che puoi giocare subito.',
    'Quando uno finisce, gli altri contano le carte rimaste: 8 50 punti, 2 20, asso 11, figure 10. Alla soglia vince chi ha meno punti.'] },
  { id: 'asso', name: 'Asso che fugge', suit: 0, players: upTo(3, 10), def: 5, game: asso, opts: [{ id: 'vite', label: 'Vite', values: [[1, '1'], [2, '2'], [3, '3']], def: 3 }], blurb: 'Una carta sola: tienila o passala al vicino, purché non sia la più bassa.', rules: [
    'Una carta a testa. L’asso è la più bassa, il re la più alta.',
    'A turno tieni la carta oppure la cambi con quella del vicino. Il mazziere parla per ultimo e cambia con il mazzo.',
    'Il re blocca lo scambio.',
    'Alla fine del giro chi ha la carta più bassa perde una vita, anche in più persone. Resta in gioco chi ha ancora vite, vince l’ultimo.'] },

  { id: 'poker', name: 'Texas Hold’em', suit: 2, players: upTo(2, 10), def: 6, game: poker, opts: [{ id: 'gettoni', label: 'Gettoni', values: [[500, '500'], [1000, '1000'], [2000, '2000']], def: 1000 }], blurb: 'Due carte coperte, cinque comuni, puntate senza limite.', rules: [
    'Ricevi due carte coperte; sul tavolo ne escono cinque comuni in tre momenti: tre, una, una. Conta la migliore mano di cinque carte su sette.',
    'Prima delle carte due giocatori mettono i bui, che raddoppiano ogni otto mani. A ogni giro puoi lasciare, vedere o rilanciare.',
    'Dalla più bassa: carta alta, coppia, doppia coppia, tris, scala, colore, full, poker, scala colore.',
    'Chi finisce i gettoni mettendo tutto concorre solo alla parte di piatto che ha coperto.',
    'I gettoni sono finti. Vinci quando restano tutti a te.'] },
  { id: 'blackjack', name: 'Blackjack', suit: 2, players: upTo(2, 7), def: 2, game: blackjack, opts: [{ id: 'gettoni', label: 'Gettoni', values: [[200, '200'], [500, '500']], def: 200 }], blurb: 'Avvicinati a 21 più del mazziere, senza superarlo.', rules: [
    'Sei mazzi. Figure 10, asso 1 oppure 11. Il numero di giocatori comprende il mazziere.',
    'Dopo la puntata ricevi due carte e vedi una carta del mazziere. Puoi chiedere carta, stare, raddoppiare (una sola carta in più) o dividere due carte dello stesso valore.',
    'Il mazziere pesca fino a 16 e si ferma da 17 in su.',
    'Asso più dieci con le prime due carte è blackjack e paga 3 a 2. La parità restituisce la puntata.',
    'Il consiglio segue la strategia di base, che riduce il vantaggio del banco ma non lo annulla. I gettoni sono finti: vinci se li raddoppi.'] },
  { id: 'bridge', name: 'Bridge', suit: 2, players: [4], def: 4, game: bridge, opts: [], blurb: 'Licita e gioco della carta in coppia con Bruno, quattro smazzate.', rules: [
    'Giochi in Sud, il compagno è Bruno in Nord. Prima si dichiara, poi si gioca il contratto.',
    'Una dichiarazione impegna a fare 6 prese più il livello, con un atout o senza atout. Ordine: fiori, quadri, cuori, picche, senza. Tre passo di fila chiudono la licita.',
    'Chi ha nominato per primo l’atout del contratto gioca la mano; le carte del compagno, il morto, si scoprono dopo la prima carta. Se il contratto è vostro giochi tu entrambe le mani.',
    'Si risponde al seme. Vince la presa l’atout più alto, altrimenti la carta più alta del seme di uscita.',
    'Prese: fiori e quadri 20 punti, cuori e picche 30, senza 30 più 10 per la prima. Da 100 punti dichiarati si segna la manche: 300, o 500 in zona. Slam e contro come da regolamento.',
    'Il computer usa una licita naturale semplice: nobili quinti, 1SA con 15–17 punti, 2♣ da 22 in su, 2 a colore debole con sei carte. Nessuna convenzione come Stayman o transfer.'] },
  { id: 'cuori', name: 'Cuori', suit: 2, players: [4], def: 4, game: cuori, mine: true, opts: [pts('Fine partita a', [50, 100], 50)], blurb: 'Gioco di prese al contrario: evita i cuori e la donna di picche.', rules: [
    'Tredici carte a testa. Prima di giocare passi tre carte: a sinistra, a destra, di fronte, poi una mano senza scambio.',
    'Apre chi ha il 2♣. Si risponde al seme; vince la carta più alta del seme di uscita, non ci sono atout.',
    'Ogni cuore preso vale 1 punto, la donna di picche 13. Nella prima presa non si possono dare punti.',
    'Non si esce a cuori finché qualcuno non ne ha scartato uno.',
    'Chi prende tutti i 26 punti ne segna zero e ne dà 26 a ciascuno degli altri. Alla soglia vince chi ha meno punti.'] },

  { id: 'klondike', name: 'Klondike', suit: 3, players: [1], def: 1, opts: [{ id: 'pesca', label: 'Carte girate', values: [[1, 'una'], [3, 'tre']], def: 1 }], blurb: 'Il solitario classico: colori alternati in colonna, semi ordinati in base.', rules: [
    'Porta ogni seme nelle basi, dall’asso al re.', 'Sulle colonne le carte scendono di valore alternando rosso e nero. Una sequenza si sposta intera; una colonna vuota accoglie solo un re.',
    'Il mazzo si può rigirare senza limiti.', 'Trascina una carta, oppure toccala: va da sola nel posto migliore. Non tutte le distribuzioni si possono risolvere.'] },
  { id: 'spider', name: 'Spider', suit: 3, players: [1], def: 1, opts: [{ id: 'semi', label: 'Semi', values: [[1, 'uno'], [2, 'due'], [4, 'quattro']], def: 1 }], blurb: 'Due mazzi, dieci colonne, scale complete dello stesso seme.', rules: [
    'Costruisci otto scale dal re all’asso dello stesso seme: quando una è completa lascia il tavolo.', 'Puoi appoggiare una carta su un’altra di un punto più alta, di qualunque seme, ma spostare insieme solo sequenze dello stesso seme.',
    'Una colonna vuota accoglie qualsiasi carta.', 'Il mazzo distribuisce una carta per colonna, solo se nessuna colonna è vuota.'] },
  { id: 'freecell', name: 'FreeCell', suit: 3, players: [1], def: 1, mine: true, opts: [], blurb: 'Tutte le carte scoperte e quattro celle libere: quasi solo ragionamento.', rules: [
    'Porta ogni seme nelle basi, dall’asso al re.', 'Sulle colonne le carte scendono di valore alternando rosso e nero. Ogni cella libera tiene una carta.',
    'Le sequenze si spostano intere se celle e colonne vuote bastano: con quattro celle libere, fino a cinque carte.', 'Quasi tutte le distribuzioni si possono risolvere.'] },
  { id: 'piramide', name: 'Piramide', suit: 3, players: [1], def: 1, mine: true, opts: [], blurb: 'Togli le carte a coppie che fanno 13 finché la piramide sparisce.', rules: [
    'Togli due carte libere che sommano 13: asso 1, fante 11, donna 12. Il re vale 13 e si toglie da solo.', 'Una carta è libera quando non ne ha altre sopra.',
    'Puoi usare anche la carta in cima agli scarti. Il mazzo si gira al massimo tre volte.', 'Tocca le due carte una dopo l’altra, oppure trascina l’una sull’altra. Si vince di rado: molte distribuzioni non hanno soluzione.'] }
];
export const info = (id: string): Info => CATALOG.find((x) => x.id === id)!;
export const defaults = (i: Info): Record<string, number> => Object.fromEntries(i.opts.map((o) => [o.id, o.def]));
