import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import puppeteer from 'puppeteer-core'
import ExcelJS from 'exceljs' // 引入 exceljs

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const CHROME_PATH =
  process.platform === 'win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const BASE_URL =
  'https://buy.yungching.com.tw/list/%E5%8F%B0%E4%B8%AD%E5%B8%82-%E5%A4%A7%E9%87%8C%E5%8D%80,%E5%8F%B0%E4%B8%AD%E5%B8%82-%E9%9C%A7%E5%B3%B0%E5%8D%80_c/500-1200_price/%E9%A0%82%E6%A8%93%E5%8A%A0%E8%93%8B,%E9%A0%82%E6%A8%93_ex/2-2_rmp'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function scrapeYungChing() {
  let browser
  const allProperties = []

  try {
    console.log('啟動瀏覽器...')
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      defaultViewport: { width: 1280, height: 800 },
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
      ],
    })

    const page = await browser.newPage()

    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    )

    let currentPage = 1
    let hasNextPage = true

    while (hasNextPage) {
      const pageUrl = `${BASE_URL}?pg=${currentPage}`
      console.log(`\n[第 ${currentPage} 頁] 正在前往：${pageUrl}`)

      await page.goto(pageUrl, { waitUntil: 'networkidle2', timeout: 60000 })

      // 滑動到頁面底部觸發懶載入
      await page.evaluate(async () => {
        await new Promise((resolve) => {
          let totalHeight = 0
          const distance = 300
          const timer = setInterval(() => {
            const scrollHeight = document.body.scrollHeight
            window.scrollBy(0, distance)
            totalHeight += distance

            if (totalHeight >= scrollHeight - window.innerHeight) {
              clearInterval(timer)
              resolve()
            }
          }, 100)
        })
      })

      // 解析頁面資料
      const properties = await page.evaluate(() => {
        const cards = Array.from(
          document.querySelectorAll('.search-result-list-item .yc-ng-buy-house-card'),
        )

        return cards.map((card) => {
          const titleEl = card.querySelector('.caseName')
          const title = titleEl ? titleEl.innerText.trim() : ''
          const parentA = card.closest('a') || card.querySelector('a')
          const url = parentA ? parentA.href : ''

          const addressEl = card.querySelector('.address')
          const address = addressEl ? addressEl.innerText.trim() : ''

          const imgEl = card.querySelector('.img-wrapper img')
          const image = imgEl ? imgEl.src : ''

          const detailSpans = Array.from(card.querySelectorAll('.case-info span'))
          const details = detailSpans
            .map((span) => span.innerText.trim())
            .filter((text) => text.length > 0)

          const tagItems = Array.from(card.querySelectorAll('.tag-list .tag-item, .tag-list li'))
          const tags = tagItems.map((li) => li.innerText.trim()).filter((text) => text.length > 0)

          const priceNumEl = card.querySelector('.discount-and-price-wrapper .price')
          const priceNum = priceNumEl ? priceNumEl.innerText.trim() : ''
          const price = priceNum ? `${priceNum}萬` : ''

          const originPriceEl = card.querySelector('.origin-price')
          const originPrice = originPriceEl ? originPriceEl.innerText.trim() : ''

          const discountEl = card.querySelector('.discount')
          const discount = discountEl ? discountEl.innerText.trim() : ''


            return {
              title,
              price,
              originPrice,
              discount,
              address,
              details,
              tags,
              image,
              url,
            }
        })
      })

      console.log(`[第 ${currentPage} 頁] 成功擷取 ${properties.length} 筆物件`)
      allProperties.push(...properties.filter(({title}) => {
        if (
          title.includes("1F") ||
          title.includes("2F") ||
          title.includes("套房")
        ) return false
        return true
      }))

      hasNextPage = await page.evaluate(() => {
        const nextBtn =
          document.querySelector('.paginationNext') ||
          document.querySelector('a.next') ||
          Array.from(document.querySelectorAll('a, button')).find(
            (el) => el.innerText.includes('下一頁') || el.innerText.includes('>'),
          )

        if (!nextBtn) return false

        const isDisabledClass =
          nextBtn.classList.contains('disabled') || nextBtn.classList.contains('is-disabled')
        const isDisabledAttr = nextBtn.hasAttribute('disabled')
        const isParentDisabled = nextBtn.parentElement?.classList.contains('disabled')

        return !isDisabledClass && !isDisabledAttr && !isParentDisabled
      })

      if (hasNextPage) {
        currentPage++
        const randomDelay = Math.floor(Math.random() * 1500) + 1500
        await delay(randomDelay)
      } else {
        console.log('已抵達最後一頁！停止翻頁。')
      }
    }

    console.log(`\n🎉 全部完成！共擷取 ${allProperties.length} 筆物件資料。`)

    // ------------------- 輸出成 Excel 檔案 -------------------
    console.log('正在匯出 Excel 檔案...')
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet('永慶房屋物件')

    // 定義欄位標題與結構
    worksheet.columns = [
      { header: '物件名稱', key: 'title', width: 30 },
      { header: '售價', key: 'price', width: 12 },
      { header: '原價', key: 'originPrice', width: 12 },
      { header: '折扣', key: 'discount', width: 15 },
      { header: '地址', key: 'address', width: 35 },
      { header: '詳細規格', key: 'details', width: 35 },
      { header: '標籤', key: 'tags', width: 25 },
      { header: '圖片網址', key: 'image', width: 40 },
      { header: '物件網址', key: 'url', width: 40 },
    ]

    // 樣式：將首列標題變粗體與背景灰底
    worksheet.getRow(1).font = { bold: true }
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' },
    }

    // 填入資料並將陣列轉為以「, 」分隔的字串
    allProperties.forEach((item) => {
      worksheet.addRow({
        title: item.title,
        price: item.price,
        originPrice: item.originPrice,
        discount: item.discount,
        address: item.address,
        details: Array.isArray(item.details) ? item.details.join(' / ') : item.details,
        tags: Array.isArray(item.tags) ? item.tags.join(', ') : item.tags,
        image: item.image,
        url: item.url,
      })
    })

    // 儲存檔案
    const now = new Date()
    let outputPath = path.join(
      __dirname,
      `yungching_${now.getMonth() + 1}_${now.getDate()}.xlsx`,
    )

    await workbook.xlsx.writeFile(outputPath)
    console.log(`Excel 檔案已成功儲存至: ${outputPath}`)
    outputPath = path.join(__dirname, `yungching_${now.getMonth() + 1}_${now.getDate()}.json`)

    fs.writeFileSync(outputPath, JSON.stringify(allProperties, null, 2), 'utf-8')
    console.log(`JSON 檔案已儲存至: ${outputPath}`)
  } catch (error) {
    console.error('抓取資料時發生錯誤:', error)
  } finally {
    if (browser) {
      await browser.close()
      console.log('瀏覽器已關閉')
    }
  }
}

scrapeYungChing()