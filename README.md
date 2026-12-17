# Karen's portfolio

Your site updates by itself a minute or two after you save a change.

## Change your words, photos or projects

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Open this project.
3. Pick a page on the left, change the text in the form, and press **Save**.

| To change | Open |
| --- | --- |
| Resume, email, LinkedIn | Resume and contact |
| Headline, intro, main photo | Home page |
| A case study, its charts or its order | Projects |
| About text, photos, the yellow note | About me |
| DrizzyGotchi | Playground |

- Leave a blank line to start a new paragraph. Put `**two stars**` around words to make them bold.
- To choose which projects show first, turn **Show right away** on or off. The rest sit behind the **See more** button.
- To hide a project, turn off **Show on the site**.
- Very long text still works, but the case study page will scroll.

## Swap your resume

1. Open **Resume and contact**.
2. Under **Resume (PDF)**, upload the new PDF and pick it.
3. Press **Save**.

The PDF is public. The copy here has your phone number taken out, so take it out of new versions too.

## If something breaks

The last working version stays online. Open the **Actions** tab on GitHub and click the red run. It says which file to fix.

Anyone can see this project's files and their old versions, so don't save anything private here, even in a hidden project.

## First-time setup

1. Create a public repository called `YOUR-USERNAME.github.io` and add these files to its `main` branch.
2. In the repository, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Publish site**, then **Run workflow**.
4. Put your address in **Web address** under **Resume and contact**, so shared links show a preview.

To look at the site on your own computer: `npm install`, then `npm run build`, then `npx serve _site`.
