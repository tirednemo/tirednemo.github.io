import { stack } from './apps/about-data.ts';
import { links } from './links.ts';

export type Reply = {
	text: string;
	/** a desktop app to offer opening */
	app?: string;
	links?: { label: string; href: string }[];
};

// Peel believes the visitor is the Boss, so his answers talk to "you"
export const greeting = "Boss! You're back! I guarded everything. What do you need?";

// the pop-ups: greetings only, jokes are for when they are asked for
export function hello() {
	const hour = new Date().getHours();
	const time = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
	return `${time}, Boss! You're back!`;
}

export const checkIns = [
	'Still here if you need me, Boss.',
	'Hello again, Boss! Just saying hi.',
	'Boss! I have been guarding very quietly. Did you notice?',
	'Psst. Hi, Boss.'
];

// what he lets slip around the vault
export const vaultLines = {
	// the first wrong try gets no remark
	wrongTwice:
		"What's wrong, Boss? Typo twice? Forgot the password? Wait... you are the Boss, right?",
	lockdown:
		"Impostor! Locking down the system NOW! ...Actually, go on, try to beat it. You don't even know the password is in a hidden file!",
	taunts: [
		'Heh... Are you even trying?',
		'Wow. Bold of you to keep guessing.',
		'Is that your final answer? Because it is wrong. Again.',
		'My grandmother types better passwords, and she is a toaster.',
		'Keep going. The countdown is enjoying this.',
		'Ooh, so close! Just kidding. Not even close.',
		'Impostor, I have seen houseplants guess better.',
		'Tick tock, impostor. Tick. Tock.'
	],
	hint: 'I must say, this is clever. No one will know to ls -a in the terminal.',
	welcomeBack:
		'Oh, Boss! You remembered the password? I never doubted you. Rough day? Oh, you were testing if I guard properly!'
};

/** `wary` is the answer while Peel doubts that the visitor is the Boss */
export const questions: { ask: string; reply: Reply; wary: string }[] = [
	{
		ask: "Who's Tasnim?",
		wary: "I don't chat with impostors. ...Fine, it's public anyway: full-stack and DevOps engineer at Grameenphone.",
		reply: {
			text: "That's you, Boss! Testing me? Full-stack and DevOps engineer at Grameenphone. Your single sign-on work onboarded 900+ enterprise users.",
			app: 'ABOUT.EXE'
		}
	},
	{
		ask: 'What has Tasnim built?',
		wary: "Asking about the Boss's work, impostor? It IS impressive. A Best Paper thesis, Eureka, and this OS.",
		reply: {
			text: "Your thesis won Best Paper at SCI-2026! Then there's Eureka, a study companion, and this very OS. I'm clearly the best part.",
			app: 'PROJECTS.DIR'
		}
	},
	{
		ask: "What's Tasnim's stack?",
		wary: `Suspicious question. ...${stack.join(', ')}. You didn't hear it from me.`,
		reply: {
			text: `${stack.join(', ')}. I alphabetised your whole toolbox once. You didn't notice.`,
			app: 'ARSENAL.SYS'
		}
	},
	{
		ask: 'How do I get in touch?',
		wary: "If you're not the Boss, go and introduce yourself properly. Here:",
		reply: {
			text: 'With yourself? Very deep, Boss. Here, in case you forgot:',
			links: [
				{ label: 'EMAIL', href: links.email },
				{ label: 'LINKEDIN', href: links.linkedin },
				{ label: 'GITHUB', href: links.github }
			]
		}
	},
	{
		ask: "What's in the vault?",
		wary: "As if I'd tell YOU. It's cameras. ...Forget I said cameras.",
		reply: { text: 'Nothing you need to ask about, Boss. You already know. Right?' }
	}
];

const jokeUrl = 'https://v2.jokeapi.dev/joke/Programming?safe-mode&type=single';

// for when the joke service cannot be reached
const spareJokes = [
	'There are 10 kinds of people: those who understand binary and those who do not.',
	'I would tell you a UDP joke, but you might not get it.',
	'A SQL query walks into a bar, goes up to two tables and asks: "Can I join you?"',
	'It works on my machine. So we shipped my machine. That is Docker.',
	'There are two hard things in computing: cache invalidation, naming things, and off-by-one errors.'
];

export async function joke(): Promise<string> {
	try {
		const response = await fetch(jokeUrl, { signal: AbortSignal.timeout(4000) });
		const data = (await response.json()) as { joke?: string };
		if (data.joke) return data.joke;
	} catch {
		// offline, blocked or too slow
	}
	return spareJokes[Math.floor(Math.random() * spareJokes.length)];
}
