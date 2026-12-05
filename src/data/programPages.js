// Detail pages for "Our Work". Text is paraphrased from the matching pages on
// alkhidmatkhawateen.org (retrieved December 2026); figures are as published there.
const charityHadith = {
  text: "Charity does not in any way decrease wealth; the servant who forgives, Allah adds to their respect, and the one who shows humility, Allah raises in the estimation of people.",
  source: "Sahih Muslim, Vol. 4, Hadith 6264",
};

const build = (slug, data) => ({
  slug,
  ...data,
  gallery: data.gallery.map(([src, caption]) => ({ src, caption })),
});

export const programPages = [
  build("orphan-care", {
    banner: "/images/work/orphan-care/hero.jpg",
    title: "Orphan Family Support Program",
    cause: "orphan",
    intro: [
      "Orphans are among the most vulnerable members of our society, particularly in deprived areas of Pakistan. Around 4.2 million orphans live in the country, and more than half of them are denied their basic rights, growing up without a mother's attention, a father's protection, or both.",
      "Alkhidmat Khawateen Trust Pakistan has built a well-connected network to reach these children before they can be exploited. Its volunteers work throughout the year to find and protect children who have no family support.",
    ],
    stats: [["112", "Clusters"], ["1,668", "Activities"], ["187", "Study centres"], ["85", "Development centres"]],
    servicesTitle: "How we care",
    services: [
      { title: "Orphan Family Support", image: "/images/work/orphan-care/family.jpg", text: "At-home assistance for children who have lost one or both parents, restoring a vital source of stability in their lives. The programme currently operates in three cities in Pakistan." },
      { title: "Aghosh Homes", image: "/images/work/orphan-care/aghosh.jpg", text: "Free residential care and a better educational environment for children who have lost their parents or paternal support. Mentoring and counselling build their confidence and prepare them to become productive citizens." },
      { title: "Homes and construction", image: "/images/work/orphan-care/karachi.jpg", text: "The programme page lists Aghosh Homes for girls in Sheikhupura, Soan Gardens (Islamabad) and Karachi, with a further home under construction in Faisal Town, Islamabad." },
    ],
    gallery: [["/images/work/orphan-care/g1.jpg", "Study time in the library"], ["/images/work/orphan-care/g2.jpg", "Dining hall"], ["/images/work/orphan-care/g3.jpg", "Morning assembly"], ["/images/work/orphan-care/g4.jpg", "Aghosh Girls Hostel"]],
  }),
  build("education", {
    banner: "/images/work/education/hero.jpg",
    title: "Education Program",
    cause: "education",
    intro: [
      "Education is the surest way for people to prosper. Alkhidmat Khawateen Trust Pakistan works to help every child learn, offering free schooling and rehabilitation support to underprivileged children.",
      "The work spans primary schools and Child Protection Centres in slum areas and other communities at minimal fees, madrasa and Nazra Quran centres, and stipends that help deserving, talented students continue into higher education.",
    ],
    quote: { text: "It is obligatory for every man and woman to attain knowledge.", source: "Al-Tirmidhi" },
    stats: [["8", "Alkhidmat schools"], ["19", "Skill development centres"], ["6", "Child protection centres"], ["2", "Youth hostels"], ["40", "Alfalah scholarships"]],
    servicesTitle: "What we run",
    services: [
      { title: "Alkhidmat Schools", image: "/images/work/education/school.jpg", text: "Primary schooling for children in slum and remote communities at minimal fees." },
      { title: "Child Protection Centres", image: "/images/work/education/protection.jpg", text: "Safe places where vulnerable children receive education and rehabilitation support." },
      { title: "Madrasa and Nazra Quran", image: "/images/work/education/quran.jpg", text: "Centres where children learn to read the Quran." },
      { title: "Alfalah Scholarships", image: "/images/work/education/scholarship.jpg", text: "Stipends for deserving and talented students pursuing further education." },
      { title: "Skill Development Centres", image: "/images/work/education/sdc.jpg", text: "Practical training that helps women become self-sufficient." },
      { title: "Stars of Islam", image: "/images/work/education/stars.jpg", text: "Weekend Islamic schools where children learn to tell right from wrong and grow into confident, practising Muslims." },
    ],
    story: {
      name: "Ghulam Rahim",
      place: "Tharparkar, Sindh",
      text: "Coming from a labouring family in the village of Ganu, Ghulam Rahim found it very hard to study. Alkhidmat provided free primary education at Chonra School, then an Alfalah Scholarship up to intermediate level. After seeking admission to graduation classes at Alkhidmat Degree College in Mithi, Ghulam Rahim now teaches 100 students at that same school, and many of them want to become teachers too.",
    },
    gallery: [["/images/work/education/g1.jpg", "Learning lab"], ["/images/work/education/g2.jpg", "Classroom"], ["/images/work/education/g3.jpg", "Quran class"], ["/images/work/education/g4.jpg", "School assembly"]],
  }),
  build("wash", {
    banner: "/images/work/wash/hero.jpg",
    title: "WASH Program",
    cause: "wash",
    intro: [
      "Water supply is a major problem in Pakistan, especially in rural areas where people lack even basic amenities. Many are forced to drink polluted water, which threatens the lives of much of the population and causes waterborne disease every year.",
    ],
    stats: [["41", "Hand pumps"], ["20", "Water wells"], ["8", "Filtration plants"], ["6", "Submersible pumps"], ["1", "Gravity flow scheme"]],
    servicesTitle: "Water solutions",
    services: [
      { title: "Community Hand Pumps", image: "/images/work/wash/handpump.jpg", text: "Sturdy, corrosion-resistant lever pumps serving communities of up to 300 people. They are economical, easy to install and can be maintained in the village without specialist parts." },
      { title: "Water Wells", image: "/images/work/wash/well.jpg", text: "A traditional rural water source, dug deep and lined with concrete rings for long life. Water is drawn with motors or hand pulleys." },
      { title: "Solar Submersible Pumps", image: "/images/work/wash/submersible.jpg", text: "Low-maintenance pumping with no fuel cost, well suited to remote areas or places with frequent power cuts. Storage tanks can replace battery backup." },
      { title: "Filtration Plants", image: "/images/work/wash/filtration.jpg", text: "Purification plants supply safe drinking water, using reverse osmosis where underground water is saline." },
      { title: "Gravity Flow Schemes", image: "/images/work/wash/gravity.jpg", text: "In hilly and remote areas, a reservoir is created where water can easily be distributed, with supply lines and new sources developed to meet demand." },
      { title: "Water Pumps", image: "/images/work/wash/pump.jpg", text: "Pumps installed where the need is urgent give communities a reliable source of clean water and improve daily life." },
    ],
    story: {
      name: "Faheem",
      place: "Tharparkar",
      text: "A local resident, Faheem now farms in the Thar desert with the support of the Trust's clean water project.",
    },
    gallery: [["/images/work/wash/g1.jpg", "Community water point"], ["/images/work/wash/g2.jpg", "New hand pump"], ["/images/work/wash/g3.jpg", "Hand pump in use"], ["/images/work/wash/g4.jpg", "Water collection"]],
  }),
  build("health-services", {
    banner: "/images/work/health-services/hero.jpg",
    title: "Health Services",
    cause: "health-services",
    intro: [
      "The World Health Organization has listed Pakistan among 57 countries with a critical shortage of health workers. The country ranks 122nd for quality of health care and is among the ten with the highest infant mortality.",
      "In response, Alkhidmat Khawateen Trust Pakistan has built a countrywide network offering health care to people whatever their means, including Mother and Child Health Care Centres, medical camps and projects in some of the most remote and under-developed areas.",
    ],
    stats: [["12", "Clinics"], ["63", "Free medical camps"], ["1", "Mother and child health care centre"]],
    servicesTitle: "Health care",
    services: [
      { title: "Clinics and Dispensaries", image: "/images/work/health-services/clinics.jpg", text: "Clinics give people in need access to a qualified doctor for an average fee of Rs. 25 to 50, including consultation and initial medicine." },
      { title: "Mother and Child Health Care", image: "/images/work/health-services/mchc.jpg", text: "The centre in Thar supports mothers and children before and after pregnancy with nutrition guidance, out-patient and in-patient care, gynaecology and obstetrics, a paediatric ward, operation theatre, laboratory, ultrasound, pharmacy and vaccination." },
      { title: "Free Medical Camps", image: "/images/work/health-services/camps.jpg", text: "Outreach camps bring qualified staff close to people who cannot afford care, offering initial diagnosis and treatment and referring patients onward when needed." },
    ],
    appeal: {
      title: "Children with metabolic disorders",
      image: "/images/work/health-services/metabolic.jpg",
      cause: "metabolic",
      text: "Hundreds of children with rare metabolic disorders such as methylmalonic acidemia cannot digest ordinary food. They depend on costly specialised formula milk and continuous medical care that many parents cannot afford. Your Zakat and Sadaqah can provide formula milk, treatment and medicines, and ongoing doctor consultations.",
    },
    story: {
      name: "Waqas",
      place: "Lahore",
      text: "Diagnosed with thalassemia at the age of six, Waqas came from a family that could not arrange regular blood transfusions, and contracted hepatitis from periodic transfusions. The Alkhidmat Thalassemia Care Centre in Lahore took on that care and has provided transfusions for several years, so Waqas, now a graduation student, can concentrate on studying while health improves.",
    },
    gallery: [["/images/work/health-services/g1.jpg", "Ambulance service"], ["/images/work/health-services/g2.jpg", "Laboratory"], ["/images/work/health-services/g3.jpg", "Diagnostic lab"], ["/images/work/health-services/g4.jpg", "Mobile health unit"]],
  }),
  build("community-services", {
    banner: "/images/work/community-services/hero.jpg",
    title: "Community Services",
    cause: "community-services",
    intro: [
      "Many people around the world face rising prices, poverty, lack of education and missing basic facilities. Measured by the Human Development Index, Pakistan faces severe problems in health, education and income, and almost half of its population lacks even basic health and education facilities.",
    ],
    servicesTitle: "Community programmes",
    services: [
      { title: "Ramadan Packages", image: "/images/work/community-services/ramadan.jpg", text: "Sehri and Iftar meals are arranged for people in need across Pakistan throughout Ramadan, and food packages help families keep the fast." },
      { title: "Qurbani", image: "/images/work/community-services/qurbani.jpg", text: "Healthy animals are procured and slaughtered to international standards, and the meat is distributed among people in need across the country." },
      { title: "Winter Packages", image: "/images/work/community-services/winter.jpg", text: "Blankets, quilts, sweaters and other warm clothing help families through extreme cold." },
      { title: "Marriage Boxes", image: "/images/work/community-services/marriage.jpg", text: "Combined marriages are arranged, and gift boxes of essentials for starting a home are given to newly married couples after their needs are verified." },
      { title: "Wheelchairs", image: "/images/work/community-services/wheelchair.jpg", text: "Many people with disabilities cannot afford a wheelchair. Providing one helps them move, manage daily tasks independently and contribute to their communities." },
      { title: "Christmas and Diwali Gifts", text: "Essentials, clothing, food packages and festive gifts for families, children and older people in underprivileged communities, so that celebrations include everyone." },
    ],
    gallery: [["/images/work/community-services/g1.jpg", "Iftar arrangement"], ["/images/work/community-services/g2.jpg", "Ration distribution"], ["/images/work/community-services/g3.jpg", "Qurbani campaign"], ["/images/work/community-services/g4.jpg", "Winter package distribution"], ["/images/work/community-services/gifts.jpg", "Marriage box distribution"]],
  }),
  build("microfinance", {
    banner: "/images/work/microfinance/hero.jpg",
    title: "Islamic Microfinance (Mawakhat)",
    cause: "microfinance",
    intro: [
      "Alkhidmat Islamic Microfinance provides interest-free microcredit so that people in need can start a business, earn a respectable income and improve their standard of living. It is founded on the Islamic teaching of Qarz-e-Hasna: helping someone in need through an interest-free loan.",
      "Through zero-cost finance, training and mentorship, the programme helps people break the cycle of poverty. Whether the funding is for a small shop, a home-based business or a skill-based enterprise, it gives them the support to stand on their own feet, with hope and dignity.",
    ],
    stats: [["PKR 75,000", "Small business loans up to"], ["PKR 50,000", "Liberation loans up to"], ["94%", "Recovery rate"]],
    servicesTitle: "How the loans help",
    services: [
      { title: "Small Business Loans", image: "/images/work/microfinance/loan.jpg", text: "Interest-free funding to start or expand a business without the burden of interest." },
      { title: "Tools to Earn", image: "/images/work/microfinance/tools.jpg", text: "Support such as sewing machines helps people turn a skill into income at home." },
      { title: "Training and Mentorship", image: "/images/work/microfinance/business.jpg", text: "Guidance alongside finance helps entrepreneurs and daily-wage earners build lasting livelihoods." },
    ],
    gallery: [["/images/work/microfinance/g1.jpg", "Small business assistance"], ["/images/work/microfinance/g2.jpg", "Skills certificates"], ["/images/work/microfinance/g3.jpg", "Livelihood support"]],
  }),
  build("disaster-management", {
    banner: "/images/work/disaster-management/hero.jpg",
    title: "Disaster Management",
    cause: "relief",
    intro: [
      "The 2005 earthquake in northern Pakistan killed thousands and left millions homeless, and in 2010 devastating floods swept across large parts of the country. Terrorism, accidents and other catastrophes have added to the suffering.",
      "Alkhidmat Khawateen Trust Pakistan has worked tirelessly through floods, earthquakes and other calamities. Truckloads of food, medicine, clothing, bedding, tarpaulins and tents are delivered to far-flung areas when disaster strikes.",
    ],
    stats: [["1,102", "Volunteers"], ["10", "Response centres"], ["50", "Shelter homes"], ["33,839", "Ration packages"], ["5,000", "People rescued"], ["9,000", "People given relief"], ["70", "Homes constructed"], ["3", "Mosques constructed"], ["3", "Schools constructed"]],
    servicesTitle: "Our response",
    services: [
      { title: "Emergency Relief", image: "/images/work/disaster-management/relief.jpg", text: "Food, medicine, clothing, bedding, tarpaulins and tents delivered to affected communities, including remote ones." },
      { title: "Winter Packages", image: "/images/work/community-services/winter.jpg", text: "Women volunteers prepare winter packages with bedding and clothing so that affected families can withstand harsh weather." },
      { title: "Ration Packages", image: "/images/work/disaster-management/rehab.jpg", text: "Packed rations help families keep food on the table while they recover." },
    ],
    story: {
      name: "Faheem",
      place: "Tharparkar",
      text: "A local resident, Faheem farms in the Thar desert with the support of the Trust's clean water project.",
    },
    gallery: [["/images/work/disaster-management/g1.jpg", "Relief truck"], ["/images/work/disaster-management/winter.jpg", "Field distribution"]],
  }),
].map((p) => ({ ...p, hadith: charityHadith }));

export const programPage = (slug) => programPages.find((p) => p.slug === slug);
