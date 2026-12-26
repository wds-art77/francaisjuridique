// Original demo entries written for the prototype. Status: awaiting teacher review.
// No textbook material. Jurisdiction: Belgium unless a note says otherwise.

export type Gender = "m" | "f" | "f. pl.";

export type GlossaryTerm = {
  id: string;
  fr: string;
  gender: Gender;
  nl: string;
  contextFr: string;
  noteNl?: string;
  noteFr?: string;
};

export const demoGlossary: GlossaryTerm[] = [
  {
    id: "jugement",
    fr: "le jugement",
    gender: "m",
    nl: "het vonnis",
    contextFr: "Le tribunal a rendu son jugement le 12 mars.",
    noteNl: "Een rechtbank wijst een vonnis, een hof wijst een arrest.",
    noteFr: "Un tribunal rend un jugement, une cour rend un arrêt.",
  },
  {
    id: "arret",
    fr: "l'arrêt",
    gender: "m",
    nl: "het arrest",
    contextFr: "La cour d'appel a confirmé le jugement par un arrêt motivé.",
    noteNl: "Valse vriend: een aanhouding door de politie heet in het Frans « l'arrestation ».",
    noteFr: "Faux ami : « de arrestatie » en néerlandais se dit « l'arrestation » en français.",
  },
  {
    id: "procureur-du-roi",
    fr: "le procureur du Roi",
    gender: "m",
    nl: "de procureur des Konings",
    contextFr: "Le procureur du Roi a décidé de poursuivre.",
    noteNl: "Belgische term. In Frankrijk: « le procureur de la République ».",
    noteFr: "Terme belge. En France : « le procureur de la République ».",
  },
  {
    id: "citation",
    fr: "la citation",
    gender: "f",
    nl: "de dagvaarding",
    contextFr: "La citation a été signifiée par huissier de justice.",
    noteNl: "In Frankrijk heet de dagvaarding in burgerlijke zaken « l'assignation ».",
    noteFr: "En France, en matière civile, on parle d'« assignation ».",
  },
  {
    id: "huissier",
    fr: "l'huissier de justice",
    gender: "m",
    nl: "de gerechtsdeurwaarder",
    contextFr: "L'huissier de justice signifie l'acte au défendeur.",
    noteNl: "In Frankrijk heet het beroep sinds 1 juli 2022 « commissaire de justice ».",
    noteFr: "En France, la profession s'appelle « commissaire de justice » depuis le 1er juillet 2022.",
  },
  {
    id: "greffe",
    fr: "le greffe",
    gender: "m",
    nl: "de griffie",
    contextFr: "Les conclusions sont déposées au greffe.",
  },
  {
    id: "tpi",
    fr: "le tribunal de première instance",
    gender: "m",
    nl: "de rechtbank van eerste aanleg",
    contextFr: "L'affaire est portée devant le tribunal de première instance.",
  },
  {
    id: "juge-de-paix",
    fr: "le juge de paix",
    gender: "m",
    nl: "de vrederechter",
    contextFr: "Le juge de paix connaît des litiges en matière de bail.",
  },
  {
    id: "cassation",
    fr: "la Cour de cassation",
    gender: "f",
    nl: "het Hof van Cassatie",
    contextFr: "La Cour de cassation ne connaît pas du fond des affaires.",
  },
  {
    id: "conclusions",
    fr: "les conclusions",
    gender: "f. pl.",
    nl: "de conclusies",
    contextFr: "Les parties échangent leurs conclusions avant l'audience.",
  },
  {
    id: "demandeur",
    fr: "le demandeur",
    gender: "m",
    nl: "de eiser",
    contextFr: "Le demandeur réclame des dommages et intérêts.",
  },
  {
    id: "defendeur",
    fr: "le défendeur",
    gender: "m",
    nl: "de verweerder",
    contextFr: "Le défendeur conteste la demande.",
  },
];
