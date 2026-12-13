// from the resume and certificate scans, newest first
type Kind = 'award' | 'placement' | 'certification';

export const entries: {
	date: string;
	kind: Kind;
	tag: string;
	title: string;
	detail?: string;
	/** scan in static/certificates/ */
	certificate?: string;
	/** for entries that group several results */
	results?: { name: string; certificate?: string }[];
}[] = [
	{
		date: '2026',
		kind: 'award',
		tag: 'BEST PAPER',
		title: '8th International Conference on Smart Computing and Informatics (SCI-2026)',
		detail:
			'Co-author: A Degradation-Aware Framework for Robust HiNet, neural network-based image steganography',
		certificate: 'best-paper-sci-2026'
	},
	{
		date: '2024–2026',
		kind: 'award',
		tag: 'SPOT AWARD ×8',
		title: 'Spot Awards, Grameenphone',
		detail:
			'Best Co-Creator ×3 · Most Resilient ×2 · Most Innovative Mind · Master of All Trades · Most Empowering'
	},
	{
		date: '2024',
		kind: 'placement',
		tag: 'TOP 10',
		title: 'Geeky Solutions Learnathon 2.0, among 1,600 participants',
		certificate: 'geeky-learnathon-2024'
	},
	{
		date: '2024',
		kind: 'certification',
		tag: 'DEGREE',
		title: 'B.Sc. in Computer Science and Engineering, IUT',
		detail: 'First Class',
		certificate: 'iut-bsc-cse'
	},
	{ date: '2023', kind: 'placement', tag: '11TH PLACE', title: 'IUT CodeRush 1.0 (CTF)' },
	{
		date: '2022',
		kind: 'certification',
		tag: 'COMPLETED',
		title: 'Machine Learning Specialization, Coursera'
	},
	{
		date: '2017',
		kind: 'certification',
		tag: 'COMPLETED',
		title: 'Graphics Design, New Horizons (60 hours)',
		certificate: 'graphics-design-2017'
	},
	{
		date: '2014–2015',
		kind: 'placement',
		tag: 'SCHOOL DAYS',
		title: 'Early competitions',
		results: [
			{ name: 'National finalist, GP–Prothom Alo i-Gen', certificate: 'i-gen-2015' },
			{
				name: '1st runner-up, Outsbook Inter-School Programming Contest',
				certificate: 'outsbook-2015'
			},
			{ name: 'Champion, Robi–Daily Star English in Schools' },
			{ name: '5th, GP–Daily Star IGNITE', certificate: 'ignite-2014' }
		]
	}
];

export const activities = 'CTFs, hackathons, datathons and competitive programming';
