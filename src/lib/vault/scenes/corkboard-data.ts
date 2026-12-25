/** the cards pinned on the IUT corkboard, oldest first by her first commit: five to a row */
export type Card = {
	name: string;
	/** what it is, shown under the name */
	kind: string;
	/** the one or two dominant technologies, shown in the coloured box */
	tech: string;
	/** the code of the course it was made for, from the IUT CSE catalogue */
	course: string;
	/** a card without a repo yet only zooms in */
	github?: string;
};

export const corkboard: Card[] = [
	{
		name: 'BOOKWORM BEAR',
		kind: 'word guessing game',
		tech: 'C++',
		course: 'CSE 4202',
		github: 'https://github.com/ibasaisaac/Bookworm-Bear'
	},
	{
		name: 'BONGOFOODIES',
		kind: 'food ordering app',
		tech: 'C++, SQL',
		course: 'CSE 4302',
		github: 'https://github.com/LazyOlaf/BongoFoodies'
	},
	{
		name: 'SIMCITY LIVEIT',
		kind: 'rentals and jobs app',
		tech: 'JavaFX',
		course: 'CSE 4402',
		github: 'https://github.com/ibasaisaac/SimCity-LiveIt-'
	},
	{
		name: 'NOT-SO-CLASSROOM',
		kind: 'campus chat and clubs',
		tech: 'React, Node',
		course: 'CSE 4510',
		github: 'https://github.com/ibasaisaac/Not-So-Classroom'
	},
	{
		name: 'BUILD&BUDGET',
		kind: 'budget tracker app',
		tech: 'Java, Firebase',
		course: 'CSE 4644',
		github: 'https://github.com/tirednemo/Build-Budget'
	},
	{
		name: 'CADENCE',
		kind: 'speech emotion recognition',
		tech: 'Python, Keras',
		course: 'CSE 4622'
	},
	{
		name: 'PACMAN AI',
		kind: 'search and RL agents',
		tech: 'Python',
		course: 'CSE 4712',
		github: 'https://github.com/tirednemo/Pacman'
	},
	{
		name: 'PANELOOZA',
		kind: 'AI comic creator',
		tech: 'Next.js, OpenAI',
		course: 'Hackathon',
		github: 'https://github.com/ShojebBhuiyan/CTRL-ALT-COMIC-panelooza'
	},
	{
		name: 'EUREKA',
		kind: 'educational chat app',
		tech: 'React Native, Gemma',
		course: 'CSE 4836',
		github: 'https://github.com/tirednemo/eureka'
	},
	{
		name: 'SHOBDO',
		kind: 'voice-enabled Bangla interface',
		tech: 'JavaScript',
		course: 'CSE 4849',
		github: 'https://github.com/tirednemo/shobdo'
	}
];
