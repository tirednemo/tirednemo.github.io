import AudioLines from '@lucide/svelte/icons/audio-lines';
import Banana from '@lucide/svelte/icons/banana';
import FlaskConical from '@lucide/svelte/icons/flask-conical';
import ImageIcon from '@lucide/svelte/icons/image';
import Utensils from '@lucide/svelte/icons/utensils';
import Wallet from '@lucide/svelte/icons/wallet';
import type { LucideIcon } from '@lucide/svelte';

export type Project = {
	name: string;
	/** shown in the viewer as NAME.APP */
	file: string;
	icon: LucideIcon;
	award?: string;
	summary: string;
	tagline: string;
	period: string;
	/** the first three show on the card */
	stack: string[];
	description: string;
	github?: string;
	live?: string;
	/** in static/certificates/ */
	certificate?: string;
	/** in static/projects/ */
	images?: { file: string; alt: string }[];
};

export const projects: Project[] = [
	{
		name: 'Image Steganography',
		file: 'STEGANOGRAPHY',
		icon: ImageIcon,
		award: 'BEST PAPER',
		summary: 'Hidden images that survive noise and blur.',
		tagline: 'Degradation-proof image hiding',
		period: 'Jan 2023 — Jun 2024',
		stack: ['PyTorch', 'OpenCV', 'Python'],
		description:
			'My undergraduate thesis: recovering images hidden inside other images even after noise, blurring or sharpening. I added a degradation layer to HiNet (Jing et al., ICCV 2021) while keeping the network invertible. The paper won Best Paper at SCI-2026.',
		certificate: 'best-paper-sci-2026'
	},
	{
		name: 'Eureka',
		file: 'EUREKA',
		icon: FlaskConical,
		summary: 'An engineering study companion with RAG and Gemma.',
		tagline: 'Engineering study companion',
		period: 'Apr 2024 — May 2024',
		stack: ['React Native', 'Python', 'GCP', 'Gemma', 'Vertex AI'],
		description:
			'A study app that answers engineering questions. I fine-tuned Gemma on databricks-dolly-15k and used retrieval over engineering textbooks to keep answers grounded.',
		github: 'https://github.com/tirednemo/eureka'
	},
	{
		name: 'Banana OS',
		file: 'BANANA_OS',
		icon: Banana,
		summary: 'The system you are poking around in.',
		tagline: 'A portfolio disguised as an OS',
		period: '2026 — Present',
		stack: ['SvelteKit', 'TypeScript', 'Tailwind', 'Svelte 5', 'GitHub Actions'],
		description:
			'A portfolio built as a retro operating system: a boot sequence, draggable windows and homemade sounds and cursors, deployed to GitHub Pages on every push.',
		github: 'https://github.com/tirednemo/tirednemo.github.io'
	},
	{
		name: 'YumCast',
		file: 'YUMCAST',
		icon: Utensils,
		summary: 'Food recommendations and ordering.',
		tagline: 'Food recommendation app',
		period: 'Aug 2023 — Sep 2023',
		stack: ['React', 'Spring Boot'],
		description:
			'A full-stack food recommendation and ordering app, built for the Therap JavaFest hackathon.',
		github: 'https://github.com/tirednemo/yum'
	},
	{
		name: 'Cadence',
		file: 'CADENCE',
		icon: AudioLines,
		summary: 'Recognising emotion in speech.',
		tagline: 'Speech emotion recognition',
		period: 'Apr 2023 — Jun 2023',
		stack: ['Python', 'Keras', 'scikit-learn', 'Flask'],
		description:
			'Benchmarked MLP, CNN, LSTM and CNN-LSTM models for recognising emotion in speech on RAVDESS and CREMA-D, then served the best one (75% accuracy) through a Flask API.'
	},
	{
		name: 'Build&Budget',
		file: 'BUILD_AND_BUDGET',
		icon: Wallet,
		summary: 'Expense tracking that reads your invoices.',
		tagline: 'Gamified expense tracker',
		period: 'Mar 2023 — Apr 2023',
		stack: ['Java', 'Android', 'Firebase', 'ML Kit'],
		description:
			'An Android expense tracker with OCR invoice scanning, bank sync and gamified budgeting.',
		github: 'https://github.com/tirednemo/Build-Budget'
	}
];
