# Static deployment on Vercel

| Setting | Value |
| --- | --- |
| Root directory | Repository root (.) containing vercel.json |
| Framework preset | Other (framework null) |
| Install command | npm ci |
| Build command | Override with an empty field, no compilation |
| Output directory | dist |
| Application environment variables | None |
| Routing | Default static serving, no rewrites |

1. Run npm ci and npm run check locally. Confirm dist/index.html is tracked. Import the private repository when ready and apply the settings above. Do not select dist as the repository root.
2. Before creating a deployment, set the intended access restrictions. The existing dist/check.html, dist/check.js and dist/__v10/ comparison tree are in the served directory. Treat them as reachable by anyone who can view the deployment. Decide whether to restrict them before public release.
3. For a preview use a nonproduction branch with previews enabled. Check the root, /#tools and /#play, refresh each, inspect module and font requests, and check sign-in flows and offline upgrades in a clean browser profile. Hash fragments stay in the browser. Paths like /tools are not equivalent.
4. After review, merge the approved revision to the configured production branch with automatic deployment enabled or promote the approved preview. Check access and repeat the smoke checks on the production domain.

No deployment was performed. ChatGPT Sites access settings, user data and hosted services do not transfer with static files. Verify acceptable access controls before sharing.
