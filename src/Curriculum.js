export const CURRICULUM = {
  "1.1": {
    id: "1.1",
    title: "Propositions",
    type: "QUIZ",
    story: "The Guild's ancient logic scrolls have been scattered across the Fog Sea. The first isle holds the key — a single truth amidst chaos. Only a sharp mind can tell a proposition from mere noise.",
    instruction: "Identify the logical proposition among these statements.",
    options: ["Clean your room!", "5 + 3 = 10", "What is logic?", "x + y = z"],
    answer: 1,
    xp: 100
  },
  "1.2": {
    id: "1.2",
    title: "Compound Propositions",
    type: "QUIZ",
    story: "Two truths meet in a storm. One holds, the other falters. In the world of logic, combining statements can be treacherous — combine them wrongly and the compass spins to madness.",
    instruction: "If P is True and Q is False, what is the value of P ∧ Q?",
    options: ["True", "False", "Indeterminate", "Both True and False"],
    answer: 1,
    xp: 150
  },
  "2.4": {
    id: "2.4",
    title: "Direct Proofs",
    type: "SORTER",
    story: "The ancient proof-stone lies shattered on the Isle of Deduction. Reassemble the fragments in their proper order, or the island's curse shall consume yer vessel whole.",
    instruction: "Drag the steps into the correct order to prove: 'If n is even, then n² is even.'",
    steps: [
      "Assume n is an even integer.",
      "By definition, n = 2k for some integer k.",
      "Square both sides: n² = (2k)² = 4k².",
      "Rewrite the expression as n² = 2(2k²).",
      "Since 2k² is an integer, n² is even by definition."
    ],
    xp: 250
  },
  "2.6": {
    id: "2.6",
    title: "Proof by Contradiction",
    type: "QUIZ",
    story: "The dread pirate ¬P sails these waters, claiming all truths are false. To defeat him, ye must use his own assumption against him — let him speak first, then watch his logic crumble.",
    instruction: "To prove a statement P by contradiction, what is your initial assumption?",
    options: ["Assume P is True", "Assume the negation ¬P is True", "Assume Q is True", "Assume nothing and observe"],
    answer: 1,
    xp: 300
  }
};