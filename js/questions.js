// Practice questions written by the team (not past papers).
// q = question, o = options, a = index of the correct option (0 = first), e = explanation
const QUIZZES = {
  mdcat: { name: "MDCAT", questions: [
    { q: "Which organelle is the main site of ATP production?", o: ["Ribosome", "Mitochondrion", "Golgi apparatus", "Lysosome"], a: 1, e: "Aerobic respiration in mitochondria produces most of the cell's ATP." },
    { q: "Which blood cells mainly carry oxygen?", o: ["Platelets", "Lymphocytes", "Red blood cells", "Neutrophils"], a: 2, e: "Red blood cells contain haemoglobin, which binds oxygen." },
    { q: "In DNA, adenine pairs with:", o: ["Guanine", "Cytosine", "Uracil", "Thymine"], a: 3, e: "A pairs with T in DNA. Uracil replaces thymine in RNA." },
    { q: "The functional unit of the kidney is the:", o: ["Nephron", "Neuron", "Alveolus", "Villus"], a: 0, e: "Each nephron filters blood and forms urine." },
    { q: "The number of molecules in one mole of a substance is about:", o: ["6.02 × 10²³", "3.00 × 10⁸", "1.60 × 10⁻¹⁹", "9.11 × 10⁻³¹"], a: 0, e: "This is Avogadro's number." },
    { q: "The pH of a neutral solution at 25 °C is:", o: ["0", "5", "7", "14"], a: 2, e: "At 25 °C, hydrogen and hydroxide ion concentrations are equal at pH 7." },
    { q: "Which type of bond involves sharing of electron pairs?", o: ["Ionic", "Covalent", "Metallic", "Hydrogen"], a: 1, e: "Covalent bonds are formed by shared pairs of electrons." },
    { q: "The SI unit of force is the:", o: ["Joule", "Watt", "Pascal", "Newton"], a: 3, e: "1 newton = 1 kg·m/s²." },
    { q: "A 12 V battery is connected to a 4 Ω resistor. The current is:", o: ["48 A", "3 A", "0.33 A", "8 A"], a: 1, e: "Ohm's law: I = V / R = 12 / 4 = 3 A." },
    { q: "Choose the correct sentence.", o: ["She don't like tea.", "She doesn't likes tea.", "She doesn't like tea.", "She not like tea."], a: 2, e: "After 'doesn't' we use the base form of the verb." }
  ]},
  ecat: { name: "ECAT", questions: [
    { q: "The derivative of x³ is:", o: ["x²", "3x²", "3x", "x⁴/4"], a: 1, e: "Power rule: d/dx xⁿ = n·xⁿ⁻¹." },
    { q: "The value of sin 30° is:", o: ["1/2", "√3/2", "1", "0"], a: 0, e: "sin 30° = 0.5." },
    { q: "The roots of x² − 5x + 6 = 0 are:", o: ["1 and 6", "−2 and −3", "2 and 3", "−1 and 6"], a: 2, e: "(x − 2)(x − 3) = 0." },
    { q: "log₁₀ 1000 equals:", o: ["2", "10", "100", "3"], a: 3, e: "10³ = 1000." },
    { q: "A body starts from rest with acceleration 2 m/s². Its speed after 5 s is:", o: ["7 m/s", "10 m/s", "25 m/s", "2.5 m/s"], a: 1, e: "v = u + at = 0 + 2 × 5 = 10 m/s." },
    { q: "Which of these is a vector quantity?", o: ["Mass", "Speed", "Velocity", "Energy"], a: 2, e: "Velocity has both size and direction." },
    { q: "Kinetic energy of a 2 kg body moving at 3 m/s is:", o: ["9 J", "6 J", "18 J", "3 J"], a: 0, e: "KE = ½mv² = ½ × 2 × 9 = 9 J." },
    { q: "The atomic number of an element is the number of:", o: ["Neutrons", "Nucleons", "Shells", "Protons"], a: 3, e: "Atomic number counts protons in the nucleus." },
    { q: "Which is a noble gas?", o: ["Nitrogen", "Argon", "Oxygen", "Chlorine"], a: 1, e: "Argon is in group 18." },
    { q: "Choose the synonym of 'rapid'.", o: ["Slow", "Weak", "Quick", "Quiet"], a: 2, e: "Rapid means fast or quick." }
  ]},
  net: { name: "NUST NET", questions: [
    { q: "∫ 2x dx equals:", o: ["x² + C", "2x² + C", "2 + C", "x + C"], a: 0, e: "The derivative of x² is 2x." },
    { q: "If f(x) = 2x + 3, then f(4) is:", o: ["9", "14", "11", "24"], a: 2, e: "2 × 4 + 3 = 11." },
    { q: "The sum of the first 10 natural numbers is:", o: ["45", "55", "50", "100"], a: 1, e: "n(n + 1)/2 = 10 × 11 / 2 = 55." },
    { q: "The slope of the line through (1, 2) and (3, 8) is:", o: ["2", "6", "1/3", "3"], a: 3, e: "(8 − 2) / (3 − 1) = 3." },
    { q: "The number of ways to arrange 4 different books in a row is:", o: ["4", "24", "16", "12"], a: 1, e: "4! = 4 × 3 × 2 × 1 = 24." },
    { q: "The unit of electric charge is the:", o: ["Ampere", "Volt", "Coulomb", "Ohm"], a: 2, e: "Charge is measured in coulombs." },
    { q: "Sound cannot travel through:", o: ["A vacuum", "Water", "Steel", "Air"], a: 0, e: "Sound needs a material medium." },
    { q: "Two 6 Ω resistors in parallel have a total resistance of:", o: ["12 Ω", "6 Ω", "36 Ω", "3 Ω"], a: 3, e: "1/R = 1/6 + 1/6, so R = 3 Ω." },
    { q: "Choose the correct spelling.", o: ["Occassion", "Occasion", "Ocasion", "Occasoin"], a: 1, e: "Occasion has two c's and one s." },
    { q: "Choose the antonym of 'expand'.", o: ["Grow", "Stretch", "Contract", "Extend"], a: 2, e: "Contract means to become smaller." }
  ]}
};
