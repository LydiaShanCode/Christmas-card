const {chromium} = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:1100,height:820}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(process.env.SITE || "http://localhost:5187");
    await page.waitForSelector(".card.ready");
    const hashes = new Set();
    for (const game of ["Snowball Bounce","Cookie Invasion","Reindeer run"]) {
      await page.getByTitle("Games",{exact:true}).click();
      await page.getByRole("button",{name:game+" · back"}).click();
      const canvas = page.locator(".flight canvas");
      await canvas.waitFor();
      for (const material of ["Cardstock","Metal","Pearl","Vellum"]) {
        await page.getByTitle("Material").click();
        await page.getByRole("menuitemradio",{name:material}).click();
        await page.waitForTimeout(280);
        const hash = await canvas.evaluate(c => {
          const data = c.getContext("2d").getImageData(0,0,c.width,c.height).data;
          let h=0, count=0;
          for(let i=3;i<data.length;i+=4) {
            if(data[i]) count++;
            h = (31*h + data[i]) | 0;
          }
          if(count < 500 || count > c.width*c.height/2) throw Error("Invalid game coverage "+count);
          return h;
        });
        assert.ok(!hashes.has(hash), game+" "+material);
        hashes.add(hash);
        await canvas.screenshot({path:"/tmp/"+game.split(" ")[0]+material+".png"});
      }
      await canvas.click({force:true});
      await page.getByRole("button",{name:"Delete",exact:true}).click();
      await page.locator(".card > canvas").first().click({position:{x:15,y:15}});
      await page.waitForTimeout(600);
    }
    assert.deepEqual(errors,[]);
    console.log("12 game and stock combinations passed");
  } finally { await browser.close(); }
})();
