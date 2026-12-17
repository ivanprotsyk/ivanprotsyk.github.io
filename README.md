# Ivan Protsyk: CV site

One file, `src/data/cv.json`, generates the web page, the PDF and the DOCX.

## Publish it

1. Create an empty **public** GitHub repository (for example `cv`, or `<username>.github.io` for the shortest address).
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**. Do this before the first push.
3. From this folder:

   ```sh
   git init -b main
   git add .
   git commit -m "CV site"
   git remote add origin https://github.com/<username>/<repository>.git
   git push -u origin main
   ```

4. The **Actions** tab shows the build. When it finishes, it links to the live page.

## Update the CV

Edit `src/data/cv.json` and push. The page and both files are rebuilt, and nothing is published if a test fails.

## Run it locally

Needs Node 22.23.4 or newer.

```sh
npm install
npx playwright install chromium
npm run dev       # live page (the downloads only exist after a build)
npm run build     # page, PDF, DOCX and preview image in dist/
npm test          # 20 Playwright tests
npm run report    # adds the test report to dist/
npm run preview   # serves dist/ at http://localhost:4321
```

## Custom domain

Add it under **Settings > Pages > Custom domain** and create the DNS records GitHub shows. Then run the workflow again so links use the new address.
