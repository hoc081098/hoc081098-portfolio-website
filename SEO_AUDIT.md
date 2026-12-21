# Technical SEO & Google Indexing Audit

- Website: https://portfolio.hoc081098.dev/
- Ngày audit: 20/12/2026 (UTC+7).
- Source: branch `main`, commit `35ba9800e4f08b3264ea05605e35776d8e160a58` (07/12/2026).
- Production: Vercel deployment `dpl_GYLEh5zJCv2YvVvBfwTiF8U3Lzgd`, trạng thái READY, cùng commit với local.
- Phạm vi: audit read-only, bao gồm source, production HTTP responses, local production build, browser rendering và Vercel
  project configuration. Báo cáo sử dụng dữ liệu GSC do chủ website cung cấp.

## 1. Executive summary

**Hiện chưa xác định được nguyên nhân khiến Google lập chỉ mục 0 URL.** Tuy nhiên, bằng chứng hiện tại cho thấy các URL quan
trọng của website đáp ứng những điều kiện kỹ thuật cơ bản để có thể được xem xét lập chỉ mục. Website phục vụ nội dung
HTML đầy đủ, có đường dẫn nội bộ, sitemap hợp lệ và cho phép crawler truy cập. [Google Search technical requirements][g-technical]
và [How Google Search works][g-how] phân biệt ba giai đoạn crawling, indexing và serving.

Kết quả quan trọng nhất:

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| URL trong sitemap | 24/24 HTTP 200, 16 bài viết và 8 trang khác |
| Nội dung bài viết trong raw HTML | 16/16 có toàn bộ phần MDX, title, description, H1 |
| Internal links | 86/86 trang kiểm tra có đường đi từ homepage qua raw HTML, gồm 62 trang tag |
| Robots | Không có meta robots chặn index hoặc X-Robots-Tag trên 86 trang hợp lệ |
| Googlebot smartphone UA mô phỏng | 6/6 trang mẫu HTTP 200, nội dung chính trùng với desktop UA |
| Tài nguyên (JS, CSS, ảnh) | 24/24 URL tài nguyên cùng origin được lấy thành công với Googlebot UA |
| Local build | Thành công, Next.js 14.2.35, 95 mục static generation |
| Production so với local | 24/24 URL sitemap khớp title, description, canonical, H1, text hash, link và heading IDs |
| Mobile | 4/4 trang mẫu render nội dung chính với JavaScript bật và tắt ở chiều rộng 390 px |
| Vercel | Custom domain công khai, không có custom firewall đang active |

Phát hiện ưu tiên:

1. **High** — domain `hoc081098-portfolio-website.vercel.app` công khai cùng nội dung với custom domain. Homepage và
   các article thiếu self-canonical. Đây là vấn đề hợp nhất URL đã xác minh.
2. **High** — URL tag không tồn tại trả HTTP 500 ở production dù local trả 404. Vercel runtime logs cho thấy lỗi xảy ra
   trong validation của article series khi danh sách MDX không được tìm thấy lúc chạy.
3. **Medium** — 62 tag pages đều crawlable và có thể được index, trong đó 44 trang chỉ có một bài. Cần xác định rõ
   trang nào có giá trị như landing page. Sitemap 24 URL chỉ phản ánh một phần không gian URL được liên kết.
4. **Medium** — một số `lastmod` trong sitemap vẫn cố định ở 03/05/2025 mặc dù source đã thay đổi trong năm 2026.

Chưa có finding Critical đã xác minh. Tình trạng 0 URL được index theo GSC là vấn đề nghiêm trọng cần điều tra,
nhưng chưa có bằng chứng về một lỗi kỹ thuật chặn toàn site. Canonical, structured data và việc gửi sitemap giúp Google
hiểu website hoặc chọn URL, còn quyết định đưa URL vào index thuộc Google.

### 1.1. Diễn giải dữ liệu Google Search Console

| Thời điểm do chủ website cung cấp | Dữ liệu |
| --- | --- |
| 14/12/2026 | 24 URL từ sitemap, 0 indexed, 19 Discovered – currently not indexed, 5 Crawled – currently not indexed |
| 14/12/2026 | Sitemap đọc thành công, lần crawl gần nhất được báo cho homepage là 09/08/2026 |
| 20/12/2026 | Live Inspection homepage và Clean Architecture cho phép crawl/index, fetch HTTP 200 |
| 20/12/2026 | Googlebot render homepage thành công, tài nguyên tải thành công, thiếu user-declared canonical |

19/24 URL (79,2%) thuộc trạng thái Discovered. Theo Google, các URL này đã được phát hiện và chưa được crawl theo dữ
liệu của báo cáo. Việc Google dự kiến tải lên máy chủ hoặc trì hoãn crawl là một khả năng, chưa đủ dữ liệu để xác nhận
website từng quá tải. 5/24 URL (20,8%) đã được crawl nhưng chưa được đưa vào index. Trạng thái đó có thể xuất hiện sau
khi Google đánh giá nội dung, tổng hợp tín hiệu hoặc trì hoãn quyết định indexing. [Page indexing report][g-index-report].

Live Inspection kiểm tra khả năng truy cập và xử lý tại thời điểm kiểm tra. Nó chưa cho biết Google đã chọn canonical
nào trong index, URL có được coi là duplicate, hay URL sẽ được lập chỉ mục. Thông tin này cần lấy từ tab Google Index
của URL Inspection. [URL Inspection tool][g-inspection].

## 2. Current website architecture and rendering strategy

### 2.1. Kiểm tra repository

| File | Vai trò |
| --- | --- |
| [package.json](package.json) | Next.js 14.2.35, React 18, TypeScript, MDX, Tailwind v4 |
| [next.config.mjs](next.config.mjs) | App Router, MDX compiler, permanent redirects, output tracing, image configuration |
| [src/app/layout.tsx](src/app/layout.tsx) | Root metadata, theme providers, common layout, Vercel Analytics/Speed Insights |
| [src/data/metadata.ts](src/data/metadata.ts) | metadataBase, title template, site description, RSS alternate |
| [src/lib/articles.ts](src/lib/articles.ts) | Tìm MDX bằng fast-glob từ source directory, import metadata, validate series/tags |
| [src/app/articles](src/app/articles) | 16 bài MDX có metadata riêng |
| [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx) | Header, dates, author, tags, article body, series navigation |
| [src/components/ArticleTableOfContents.tsx](src/components/ArticleTableOfContents.tsx) | Mục lục và active heading sau khi hydrate |
| [src/lib/mdx/rehype-article-headings.mjs](src/lib/mdx/rehype-article-headings.mjs) | Sinh ID heading khi compile |
| [src/app/robots.ts](src/app/robots.ts), [src/app/sitemap.ts](src/app/sitemap.ts) | Crawl directives và danh sách URL |
| [src/app/tags/[tag]/page.tsx](src/app/tags/%5Btag%5D/page.tsx) | Tag listing và dynamic segment |
| [src/app/series/[series]/page.tsx](src/app/series/%5Bseries%5D/page.tsx) | Series listing và canonical riêng |
| [src/app/feed.xml/route.ts](src/app/feed.xml/route.ts) | Fetch article HTML, trích nội dung MDX, tạo RSS |
| [src/app/api/og/route.tsx](src/app/api/og/route.tsx), [src/app/opengraph-image.tsx](src/app/opengraph-image.tsx) | Tạo ảnh social preview ở Edge Runtime |

### 2.2. Kết quả local production build

Chạy `NEXT_PUBLIC_SITE_URL=https://portfolio.hoc081098.dev pnpm build` với Node.js 22.15.0, pnpm 10.24.0. Build thành
công và tạo 95 mục static generation. Production Vercel dùng Node.js 24.x. Sau đó chạy
`NEXT_PUBLIC_SITE_URL=https://portfolio.hoc081098.dev pnpm start --hostname 127.0.0.1 --port 3187`.

| Route | Rendering strategy (Next.js build/prerender manifest) |
| --- | --- |
| `/`, `/about`, `/articles`, `/projects`, `/uses`, `/series` | Static HTML lúc build |
| `/series/[series]` (2) và `/tags/[tag]` (62) | SSG qua `generateStaticParams`, có fallback runtime cho slug khác |
| `/articles/<slug>` (16) | Dynamic SSR theo request, có client hydration |
| `/robots.txt`, `/sitemap.xml` | Static metadata routes |
| `/feed.xml`, `/api/og`, `/opengraph-image` | Dynamic route handlers, hai OG routes ở Edge Runtime |

Raw HTML cho thấy MDX đã được render phía server dù `ArticleLayout` dùng `'use client'`. Các phần phụ thuộc JavaScript
như mở mục lục, theo dõi heading active hoặc nút lịch sử trình duyệt được hydrate sau. Nội dung chính và heading có sẵn
trước khi JavaScript chạy. Mô hình phù hợp là **hybrid SSG + SSR + client hydration**.

Article dynamic routes có thể được đánh giá riêng để prerender tại build nếu toàn bộ dữ liệu tĩnh, nhưng kết quả hiện tại
đã có HTML đầy đủ. Google hỗ trợ JavaScript rendering và hưởng lợi từ HTML render sẵn. [JavaScript SEO][g-js].

## 3. Verified findings and supporting evidence

Các finding dưới đây ghi mức độ tin cậy đối với quan sát, tách khỏi mức độ tin cậy về nguyên nhân của việc 0 URL indexed.

### F01 — High — Hai hostname phục vụ cùng nội dung, canonical thiếu trên 22/24 URL sitemap

| | Chi tiết |
| --- | --- |
| Evidence | Vercel Domains liệt kê hai domain verified và đều không cấu hình redirect. Custom domain và public `.vercel.app` alias trả 200 cho homepage, Clean Architecture, series From Domain to Production. SHA-256 của normalized main/article text giống nhau trên cả hai host cho từng mẫu. Homepage và Clean Architecture không có canonical, meta robots hoặc X-Robots-Tag noindex trên cả hai host. Hai series detail đã có canonical đúng về custom domain. Query `?utm_source=seo-audit` trên Clean Architecture cũng trả 200 cùng 2.984 từ theo phép đếm whitespace. |
| Source | [src/data/metadata.ts](src/data/metadata.ts), [src/app/layout.tsx](src/app/layout.tsx), [src/app/series/[series]/page.tsx](src/app/series/%5Bseries%5D/page.tsx), các MDX metadata |
| Impact | Google có thể khám phá nhiều URL cho cùng nội dung, cần hợp nhất tín hiệu và chọn preferred URL. Query tracking cũng tạo biến thể. Sitemap hiện dùng custom domain, là một tín hiệu có lợi. |
| Confidence | High đối với duplicate URL và canonical thiếu. Low đối với giả thuyết đây là nguyên nhân chính của 0 indexed vì chưa biết Google có gặp alias hoặc chọn canonical nào. |
| Recommended fix | Tập trung host về `https://portfolio.hoc081098.dev` bằng permanent redirect từ public production alias, giữ path và query cần thiết. Thêm self-canonical riêng cho homepage, main pages, mỗi article, series và tag có chủ đích index. Dùng một nguồn site origin đã validate. |
| How to verify | GET host alias + article paths phải trả 301/308 đến URL custom tương ứng. Kiểm tra 24 URL sitemap có đúng một canonical tuyệt đối ở raw head, HTTP 200 và cùng URL chuẩn. Kiểm tra query tracking có self-canonical về URL sạch. Sau crawl mới, xem Google-selected canonical trong GSC. |

Google dùng redirect và canonical annotation làm tín hiệu mạnh, còn sitemap là tín hiệu yếu hơn. Canonical là tùy chọn và
Google có thể tự chọn URL đại diện. [Canonicalization methods][g-canonical].

### F02 — High — Tag không tồn tại trả 500 ở production

| | Chi tiết |
| --- | --- |
| Evidence | GET `/tags/does-not-exist-seo-audit` và `/tags/seo-audit-missing-second` đều trả 500 ở custom domain. Header `x-matched-path: /500`, `x-vercel-cache: MISS`. Cùng tag thứ nhất ở local production build trả 404. Vercel runtime logs đúng request lúc 16:03:20 UTC có lỗi `Invalid article series "from-domain-to-production": article "ddd-entity-value-object-aggregate-root" does not exist`. Các tag hợp lệ đều trả 200. |
| Source | [src/app/tags/[tag]/page.tsx](src/app/tags/%5Btag%5D/page.tsx), [src/lib/articles.ts](src/lib/articles.ts), [next.config.mjs](next.config.mjs) |
| Impact | URL sai, tag đã xóa hoặc URL do crawler đoán có thể gây server error thay vì nhận status 404 chính xác. Nếu 5xx lặp lại nhiều, Google có thể giảm crawl rate. Các URL sitemap đều thành công trong audit này. |
| Confidence | High về lỗi và khác biệt local/production. High về lỗi danh sách articles lúc runtime, medium về nguyên nhân tracing cụ thể. Low về tác động lịch sử tới indexing tới khi có Crawl Stats. |
| Recommended fix | Vì tag/series là tập route được tạo khi build, thử `export const dynamicParams = false` cho hai route động để slug chưa generate kết thúc bằng 404. Nếu cần runtime fallback, sửa file tracing hoặc dùng article registry tại build để tránh phụ thuộc glob vào source files chưa được đóng gói. |
| How to verify | Build và test trên Vercel preview rồi production. Tag hợp lệ trả 200, hai slug thiếu và series thiếu trả 404, không có runtime error. Kiểm tra build trace và logs sau triển khai. |

Bằng chứng chi tiết từ local build:

- `.next/server/app/tags/[tag]/page.js.nft.json` và series detail trace không liệt kê file MDX.
- Trace của Clean Architecture article liệt kê 16 file MDX.
- `next.config.mjs` chỉ khai báo `outputFileTracingIncludes` cho `/articles/*`.
- `getAllArticles()` quét `./src/app/articles`, sau đó validate toàn bộ article series. Trên runtime fallback thiếu
  source MDX, đường đi này có thể ném lỗi trước khi `notFound()` được gọi.

Lỗi runtime đã được tái hiện, cần kiểm chứng file packaging hoặc thay đổi route config trên preview trước khi kết luận
chi tiết về file nào có mặt trong function bundle. [Next.js 14 route segment config][n-segment] · [HTTP status codes][g-http].

### F03 — Medium — Không gian URL tag lớn hơn sitemap và nhiều landing page trùng phạm vi nội dung

| | Chi tiết |
| --- | --- |
| Evidence | Từ 24 trang sitemap, raw anchors phát hiện 62 tag URL. Cả 62 trả 200, có title/description riêng nhưng thiếu canonical và noindex. 44 tag chỉ có một article, 11 tag có hai, 7 tag có từ ba trở lên. 62 tag chỉ tạo 29 tập article membership khác nhau. Ví dụ `/tags/ios`, `/tags/rx`, `/tags/rxswift`, `/tags/thread-safety` cùng liệt kê một bài. Các trang có heading/tag label khác nhau, nên đây là trùng phạm vi danh sách, không phải đã xác minh full HTML duplicate. |
| Source | [src/app/tags/[tag]/page.tsx](src/app/tags/%5Btag%5D/page.tsx), [src/lib/articles.ts](src/lib/articles.ts), [src/app/articles/page.tsx](src/app/articles/page.tsx), [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx) |
| Impact | Tăng số URL Google có thể khám phá lên ít nhất 86 trang chính thức. Nhiều listing gần giống nhau có thể có giá trị độc lập thấp và phân tán các tín hiệu khám phá. |
| Confidence | High về số lượng và membership. Medium về chất lượng/tác động crawl của tag pages. |
| Recommended fix | Chọn chính sách rõ ràng. Với tag dùng để lọc và điều hướng, ưu tiên giữ route và link hoạt động, cân nhắc `noindex, follow` cho listing chưa có giá trị tìm kiếm riêng. Nếu muốn index một số tag như landing page, bổ sung nội dung riêng, dùng canonical và đưa vào sitemap có chủ đích. |
| How to verify | Kiểm tra 62 URL đều tiếp tục trả 200, bài vẫn truy cập được từ article index. Kiểm tra robots metadata phù hợp chính sách và GSC theo thời gian phân biệt các URL loại trừ có chủ đích. |

Omitting URL khỏi sitemap vẫn cho phép Google tìm thấy URL qua link. Tag pages không cần chặn robots.txt để Google
có thể đọc noindex nếu lựa chọn noindex cho chúng. [Sitemaps overview][g-sitemap-overview] · [Robots meta][g-robots-meta].

### F04 — Medium — Sitemap hợp lệ nhưng một số lastmod đã cũ

| | Chi tiết |
| --- | --- |
| Evidence | Sitemap HTTP 200, XML parse được với namespace sitemaps.org, 24 URL tuyệt đối HTTPS trên đúng custom domain, không có URL trùng, tất cả lastmod có định dạng UTC ISO. 24/24 URL trả 200 trực tiếp. 16 article lastmod được lấy từ article metadata. Homepage, About, Projects, Uses vẫn hard-code `2025-05-03`. Git cho thấy thay đổi đáng kể homepage (`c249b63`, 11/08/2026), About (`a127d51`, 12/08/2026) và Projects (`89c2842`, 10/08/2026). |
| Source | [src/app/sitemap.ts](src/app/sitemap.ts), [src/data/homepage-data.ts](src/data/homepage-data.ts), [src/app/about/page.tsx](src/app/about/page.tsx), [src/data/project-data.ts](src/data/project-data.ts) |
| Impact | Lastmod không phản ánh cập nhật quan trọng có thể làm giảm độ tin cậy của tín hiệu cập nhật. Homepage còn hiển thị bài mới nhất nhưng lastmod đứng yên. Mốc này không phải lời giải thích đầy đủ cho tình trạng 0 indexed. |
| Confidence | High về dữ liệu và source. Medium về ảnh hưởng tới lịch crawl. |
| Recommended fix | Duy trì ngày cập nhật có ý nghĩa của các static page. Với homepage và listing, cân nhắc latest article update khi danh sách thực sự thay đổi. Nếu không thể xác định ngày đáng tin cậy, bỏ lastmod trên route đó. Chuẩn hóa homepage loc thành URL có `/`; hai cách viết hiện được HTTP coi là root. Có thể bỏ priority/changefreq vì Google không sử dụng. |
| How to verify | Parse XML sau build/deploy, so sánh lastmod với source có thẩm quyền, kiểm tra URL đúng canonical, HTTP 200, không đưa tag noindex hoặc redirect vào sitemap. |

[Build and submit sitemap][g-sitemap] giải thích Google dùng lastmod khi chính xác và bỏ qua priority/changefreq.
Không cập nhật ngày hàng loạt chỉ để tạo tín hiệu mới.

### F05 — Medium — Hai route placeholder ngoài sitemap đang cho phép index

| | Chi tiết |
| --- | --- |
| Evidence | `/speaking` và `/thank-you` trả 200, không noindex, có lần lượt khoảng 44 và 42 từ nội dung main. Route Speaking cho biết chưa có public talks, Thank You là trang xác nhận đăng ký newsletter. Cả hai không nằm trong sitemap, không thấy incoming link trong tập 86 trang đã crawl. |
| Source | [src/app/speaking/page.tsx](src/app/speaking/page.tsx), [src/app/thank-you/page.tsx](src/app/thank-you/page.tsx) |
| Impact | Nếu URL được phát hiện từ nguồn cũ hoặc bên ngoài, Google có thể đánh giá các trang với nội dung hạn chế so với mục đích tìm kiếm. |
| Confidence | High về response và internal graph. Low về việc Google từng biết các URL và đánh giá soft 404. |
| Recommended fix | Xác định route còn phục vụ workflow nào. Giữ trang xác nhận cần dùng với noindex; trang Speaking có thể bổ sung nội dung thực tế trước khi index hoặc đặt noindex nếu chỉ là placeholder. Nếu thực sự đã bỏ route, dùng 404/410 hoặc redirect đến trang thay thế tương đương. |
| How to verify | Kiểm tra URL trả đúng status/noindex theo quyết định, không nằm trong sitemap nếu noindex; giữ workflow newsletter nếu đang dùng. |

Không có bằng chứng những trang này thuộc 24 URL GSC báo cáo. [Soft 404 guidance][g-soft404].

### F06 — Medium — Article SSR không được CDN cache như các trang static

| | Chi tiết |
| --- | --- |
| Evidence | Homepage/index/series/tag được prerender. Homepage có `x-vercel-cache: HIT`, `age: 1151079`, `cache-control: public, max-age=0, must-revalidate`. Các 16 article sample đều MISS, age 0, Clean Architecture trả `private, no-cache, no-store, max-age=0, must-revalidate`. Nội dung chính 16/16 đầy đủ ngay trong HTTP 200. |
| Source | [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx), [src/lib/articles.ts](src/lib/articles.ts), build route report |
| Impact | Article SSR có nhiều công việc theo request hơn trang static. Khi phát sinh latency, server error hoặc cold start, khả năng crawl có thể kém ổn định. Audit hiện tại chưa thấy lỗi ở 16 article. |
| Confidence | High về rendering strategy và headers hiện tại. Low về cache/latency là nguyên nhân indexing. |
| Recommended fix | Giữ SSR hiện tại trong giai đoạn sửa lỗi nhỏ. Đo nhu cầu thực tế trước khi cân nhắc static prerender các bài bằng khả năng của Next.js vì nội dung bài nằm trong repository và update theo deployment. |
| How to verify | So sánh build route report, raw content, deep links, cache header, repeated GET, thời gian và error rate trên preview. Kiểm tra GSC Crawl Stats và runtime logs trước khi quyết định triển khai tối ưu rộng. |

Google có thể điều chỉnh crawl capacity theo khả năng phản hồi của host. [Crawl budget management][g-budget].

### F07 — Low — Có bản dịch EN/VI nhưng thiếu liên kết ngôn ngữ và hreflang

| | Chi tiết |
| --- | --- |
| Evidence | `/articles/csharp-union-types` và `/articles/csharp-union-types-vi` là hai bản tiếng Anh/Việt của cùng bài, có title/description và nội dung tương ứng từng ngôn ngữ. Cả 24 URL sitemap không có hreflang. Root layout luôn đặt html lang="en", 13/16 bài đặt article lang="vi" và 3 bài lang="en". Hai bài Union đều thiếu canonical. |
| Source | [src/app/layout.tsx](src/app/layout.tsx), [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx), [English MDX](src/app/articles/csharp-union-types/page.mdx), [Vietnamese MDX](src/app/articles/csharp-union-types-vi/page.mdx) |
| Impact | Thiếu tín hiệu liên hệ giữa các phiên bản ngôn ngữ và HTML document lang có thể làm giảm khả năng hỗ trợ accessibility. Google xác định ngôn ngữ chủ yếu từ nội dung hiển thị. |
| Confidence | High về markup và cặp dịch đã xác định. Low về ảnh hưởng đến indexing toàn site. |
| Recommended fix | Cặp Union Types có thể dùng self-canonical cho từng bản, hreflang reciprocal en/vi bao gồm chính nó và link chuyển bản dịch trong bài. Các bài khác dùng article lang hiện có, cân nhắc document lang phù hợp nếu thực hiện được đơn giản. |
| How to verify | Raw HTML có hai hreflang tuyệt đối đối ứng, mỗi bản có canonical của chính ngôn ngữ đó, link chuyển bài trả 200, main text đúng ngôn ngữ. |

Bản dịch với nội dung chính ở ngôn ngữ khác nhau thường là URL riêng. [Localized versions][g-localized] · [Managing multilingual sites][g-language].

### F08 — Low — Metadata social có sẵn, URL nhận diện còn thiếu nhất quán và chưa có JSON-LD

| | Chi tiết |
| --- | --- |
| Evidence | 24/24 URL có OG và Twitter metadata; 16 bài khai báo type article. Sample Clean Architecture, Union Types và Aggregate có article:published_time và modified_time khớp dữ liệu nguồn, thiếu og:url. 4 ảnh OG được chọn đại diện (home generated, Union generated, Clean Architecture custom, series cover) đều trả 200 image/png. Cả 86 trang hợp lệ không có script application/ld+json. |
| Source | [src/data/metadata.ts](src/data/metadata.ts), [src/app/opengraph-image.tsx](src/app/opengraph-image.tsx), [src/app/api/og/route.tsx](src/app/api/og/route.tsx), article MDX metadata, [src/app/series/[series]/page.tsx](src/app/series/%5Bseries%5D/page.tsx) |
| Impact | Metadata nhận diện thiếu liên kết URL chuẩn và structured data có thể giới hạn thông tin máy đọc được cho author, bài viết, ngày và khả năng rich-result presentation. |
| Confidence | High về sự thiếu JSON-LD và metadata đã kiểm tra. Low về tác động tới indexability. |
| Recommended fix | Sau canonical, đồng bộ og:url và URL entity. Bổ sung BlogPosting JSON-LD tại ArticleLayout hoặc server wrapper bằng dữ liệu thật từ article metadata, Person/author profile URL, datePublished/dateModified, title, description và image phù hợp. Homepage có thể thêm Person/WebSite nếu hữu ích và thông tin hiện hữu. Không cần dependency mới. |
| How to verify | Parse JSON-LD từ raw HTML, kiểm tra URL/ảnh/dates và main content, chạy Google Rich Results Test cho bài đại diện. Kiểm tra OG/Twitter preview với ảnh và URL nguyên vẹn. |

Structured data giúp mô tả nội dung và có thể tăng khả năng hiển thị dạng kết quả nâng cao. [Article structured data][g-article] ·
[Structured data introduction][g-structured].

### F09 — Low — RSS hoạt động nhưng feed autodiscovery thiếu trên series detail

| | Chi tiết |
| --- | --- |
| Evidence | `/feed.xml` HTTP 200 application/xml, parse được, đủ 16 item có content:encoded và link custom domain. 22/24 URL sitemap có RSS alternate đúng. Hai series detail không có RSS alternate vì metadata cấp route khai báo alternates riêng cho canonical. Root metadata dùng trực tiếp env var cho feed URL, trong khi metadataBase/robots/sitemap có fallback. Feed source dùng s-maxage=31556952 và không kiểm tra status của article fetch trước khi trích nội dung. Response hiện quan sát được `max-age=0, must-revalidate`, age 0, MISS. |
| Source | [src/data/metadata.ts](src/data/metadata.ts), [src/app/series/[series]/page.tsx](src/app/series/%5Bseries%5D/page.tsx), [src/app/feed.xml/route.ts](src/app/feed.xml/route.ts) |
| Impact | Feed discovery kém nhất quán, URL feed có nguy cơ sai khi thiếu env, cache hoặc upstream fetch error có thể làm feed chậm/cũ hoặc hỏng. Hiện feed đầy đủ và hoạt động. |
| Confidence | High về response và source. Medium về rủi ro tương lai, low về indexing. |
| Recommended fix | Khi refactor canonical, bảo toàn alternate RSS qua metadata cấp route, dùng fallback site origin thống nhất. Kiểm tra status fetch và chính sách TTL có phù hợp cập nhật bài viết. |
| How to verify | RSS alternate trong raw head của từng route cần thiết, XML 200, chính xác 16 item hiện có, link/data đúng custom domain, feed cập nhật khi có bài mới. |

RSS hữu ích cho discovery và subscriber. [Google sitemap formats][g-sitemap].

### F10 — Low — Semantic HTML nhìn chung tốt, một bài chưa chia heading đúng ngữ nghĩa

| | Chi tiết |
| --- | --- |
| Evidence | 24/24 URL sitemap có một H1 trong main. 16/16 MDX có `article` và `data-mdx-content` với nội dung rõ ràng. Các ảnh trong article body đều có attr alt trong sample crawl. Bài Type Constructor và Kind chỉ có H1, các tiêu đề mục đang là đoạn Markdown bold. Một số bài có heading lồng H2/H3/H4. |
| Source | [src/components/SimpleLayout.tsx](src/components/SimpleLayout.tsx), [src/components/Card.tsx](src/components/Card.tsx), [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx), [Type Constructor MDX](src/app/articles/type-constructor-and-kind/page.mdx) |
| Impact | Heading rõ ràng hỗ trợ người đọc, screen reader và mục lục của bài. |
| Confidence | High về markup. Low về tác động đến việc index. |
| Recommended fix | Chuyển các tiêu đề mục thực sự của bài Type Constructor sang H2/H3 phù hợp khi chỉnh nội dung, giữ title/H1 hiện có và cập nhật lastUpdatedAt theo thay đổi thật. Kiểm tra các bài khi biên tập. |
| How to verify | Raw HTML heading tree, anchor ID duy nhất, mục lục hoạt động và body content đầy đủ. |

Google không quy định số lượng hay thứ tự heading như một điều kiện index. [SEO Starter Guide][g-starter].

### F11 — Pass — Raw HTML, title và nội dung chính đầy đủ

| | Chi tiết |
| --- | --- |
| Evidence | 24 title và 24 description đều khác nhau, không rỗng. 16 bài có hash normalized main text khác nhau, khoảng 541–3.564 từ theo phép đếm tách whitespace, bao gồm prose, code và ví dụ. Clean Architecture có 2.984 từ, Aggregate 1.524. Raw HTML chứa heading, paragraph và liên kết trước JavaScript. 24/24 title/description/H1/body hash và link set khớp local build. |
| Source | [src/app/articles](src/app/articles), [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx), [src/app/articles/page.tsx](src/app/articles/page.tsx) |
| Impact | Google có thể đọc content trực tiếp từ HTTP response. Tựa đề và mô tả riêng hỗ trợ xác định chủ đề. Không thấy dấu hiệu app shell trống hoặc fallback title trên URL hợp lệ. |
| Confidence | High về raw HTML; chất lượng và quyết định indexing của Google vẫn chưa xác định. |
| Recommended fix | Duy trì content server-render, title và description riêng, tránh chuyển main content thành fetch chỉ sau hydration. |
| How to verify | Crawl raw HTML không chạy JS, assert title, description, H1, body và link đúng cho từng bài; đối chiếu Google-rendered HTML khi có URL Inspection. |

[JavaScript SEO][g-js] · [Title links][g-title] · [Snippets][g-snippet].

### F12 — Pass — Internal links và discovery của toàn bộ bài viết

| | Chi tiết |
| --- | --- |
| Evidence | Homepage raw HTML có 5 link article khác nhau, article index có đủ 16, series listings có các link theo thứ tự phần. Graph traversal theo raw anchor href đi từ homepage đến 86/86 trang (24 sitemap và 62 tags). Không có orphan trong tập URL được ưu tiên index. |
| Source | [src/app/page.tsx](src/app/page.tsx), [src/components/Header.tsx](src/components/Header.tsx), [src/components/Card.tsx](src/components/Card.tsx), [src/app/articles/page.tsx](src/app/articles/page.tsx), [src/app/series/[series]/page.tsx](src/app/series/%5Bseries%5D/page.tsx) |
| Impact | Google có thể khám phá bài cũ qua menu/article index ngay cả khi homepage chỉ hiển thị vài bài gần đây. |
| Confidence | High về link graph của website hiện tại. Low về thời điểm và tần suất Google thật sự đi theo từng link. |
| Recommended fix | Giữ anchor href và link index. Bổ sung bài liên quan theo ngữ cảnh tự nhiên khi biên tập, đặc biệt các bài standalone có nội dung liên quan. |
| How to verify | Crawl từ homepage không JS, đánh dấu visited paths, yêu cầu tất cả article sitemap reachable và internal target URL hợp lệ. |

[Google link best practices][g-links].

### F13 — Pass — Crawl directives, HTTPS, redirects và tài nguyên

| | Chi tiết |
| --- | --- |
| Evidence | robots.txt trả Allow: / cho wildcard, sitemap trỏ đúng custom domain. 86/86 trang hợp lệ không có meta/X-Robots-Tag chặn index. HTTP root chuyển 308 sang HTTPS, trailing slash `/articles/` và Clean Architecture chuyển 308 về URL sạch. Hai redirect cũ trong Next config trả 308 đúng target, cả target đều nằm trong 24 URL trả 200. Unknown root/article/path đổi chữ hoa trả 404 với noindex; unknown series trả 404. Unknown tag là ngoại lệ F02. |
| Source | [src/app/robots.ts](src/app/robots.ts), [next.config.mjs](next.config.mjs), [src/app/not-found.tsx](src/app/not-found.tsx) |
| Impact | Không thấy robots block, global noindex, SPA fallback 200 cho nonexistent article, hay redirect chain tại các biến thể kiểm tra. |
| Confidence | High với response hiện tại, chưa xác minh lịch sử crawl hoặc IP Googlebot thực. |
| Recommended fix | Duy trì status và redirect hiện có, xử lý host alias theo F01 và tag error F02. |
| How to verify | GET không tự follow redirect, rồi follow target, kiểm tra status, Location, content-type, meta robots và X-Robots-Tag. Lặp lại với Googlebot UA và URL Inspection thực. |

[Google HTTP status codes][g-http] · [Redirects][g-redirects] · [Robots.txt][g-robots] · [Robots meta][g-robots-meta].

### F14 — Pass — Vercel production và crawlability hiện tại

| | Chi tiết |
| --- | --- |
| Evidence | Vercel project framework Next.js, production READY từ commit 35ba980, verified custom domain. Password protection/trusted IP tắt. SSO protection áp dụng theo cấu hình all_except_custom_domains. Active firewall API trả configured: false (default firewall). Hai system project/branch aliases trả 302 SSO và X-Robots-Tag noindex; public alias riêng vẫn trả 200 như F01. 6/6 Googlebot smartphone UA request trả HTTP 200 cùng main text hash và không có block header. 24/24 first-party JS/CSS/image resources của nhóm home/index/Clean Architecture/Aggregate trả 200 với UA này. |
| Source | Vercel project/deployment/domains và active firewall API (read-only), production curl responses. Không có vercel.json hoặc middleware được track trong repository ở commit audit. |
| Impact | Không có bằng chứng cấu hình hiện tại cản crawler trên custom domain, nhưng mock UA không chứng minh Googlebot thực tế được CDN xử lý y hệt. User cung cấp Live Inspection thành công củng cố kết quả truy cập hiện tại. |
| Confidence | High với project settings và response mẫu hiện tại. Chưa đủ bằng chứng về rate-limit hoặc lịch sử Googlebot. |
| Recommended fix | Xem Crawl Stats và request logs/Firewall events cho Googlebot thật, đối chiếu các giai đoạn deploy và 5xx. Giữ preview protection nếu phù hợp, xử lý public alias theo F01. |
| How to verify | Live Inspection từ GSC, xác minh Googlebot theo hướng dẫn Google, kiểm tra HTTP status, resource fetch và event logs. |

[Googlebot verification][g-verify-bot] · [Google crawl troubleshooting][g-crawl-errors].

### F15 — Pass — Mobile rendering và navigation đủ nội dung

| | Chi tiết |
| --- | --- |
| Evidence | Chrome headless với iPhone 13 emulation (390 CSS px), fresh context từng lần. 4/4 URL sample trả 200 với JS bật và tắt. Home, index, Clean Architecture, Aggregate đều có một H1 và nội dung chính trong viewport responsive; không có document-level horizontal overflow (scrollWidth 390). MDX word count giống nhau bật/tắt JS. Điều hướng client từ index tới Clean Architecture thành công. Deep link desktop `#ket-luan` hiển thị đúng heading với top khoảng 96 px. |
| Source | [src/app/providers.tsx](src/app/providers.tsx), [src/components/Header.tsx](src/components/Header.tsx), [src/components/ArticleLayout.tsx](src/components/ArticleLayout.tsx), [src/components/ArticleTableOfContents.tsx](src/components/ArticleTableOfContents.tsx), [src/styles/tailwind.css](src/styles/tailwind.css) |
| Impact | Không thấy main content bị giấu sau tương tác mobile hoặc phụ thuộc vào JS mới xuất hiện. Mục lục xuất hiện sau hydration, không ảnh hưởng khả năng đọc nội dung. |
| Confidence | High cho 4 URL và viewport đã thử, không đại diện toàn bộ device/network. |
| Recommended fix | Giữ mobile parity. Kiểm tra field Core Web Vitals, tiếp tục theo dõi ảnh, code blocks và hydration layout shift. |
| How to verify | Mobile browser JS on/off, Lighthouse hoặc Chrome trace, Google smartphone URL Inspection. Đánh giá thêm CrUX/GSC CWV nếu có đủ field samples. |

Lab measurements (mỗi route một lần JS bật, mạng tại nơi audit, không CPU/network throttle):

| Route | TTFB (ms) | LCP (ms) | CLS | Window load (ms) |
| --- | ---: | ---: | ---: | ---: |
| Homepage | 158 | 472 | 0 | 419 |
| Article index | 157 | 284 | 0 | 463 |
| Clean Architecture | 610 | 1.212 | 0,0062 | 2.729 |
| Aggregate | 167 | 676 | 0 | 887 |

Không thấy pageerror, failed request hoặc HTTP error khi JS bật trong 4 lượt. Khi tắt JS, Playwright ghi nhận preload
webpack báo blocked/csp do môi trường kiểm thử tắt scripting; cùng URL tài nguyên truy cập HTTP 200 khi kiểm tra
trực tiếp. Số đo LCP/CLS này là số đo lab ngắn, chưa có INP hoặc field data theo percentile. Audit chưa thấy vấn đề
performance nghiêm trọng trong sample. [Mobile-first indexing][g-mobile] · [Core Web Vitals][g-cwv].

## 4. Possible causes of Google indexing issue

| Giả thuyết | Bằng chứng ủng hộ và giới hạn | Confidence về nguyên nhân |
| --- | --- | --- |
| Google trì hoãn crawl hoặc crawl demand thấp | 19 Discovered, lần crawl homepage gần nhất báo 09/08, external links công khai có nhưng chưa đo Google thực sự biết nguồn nào. Không có đủ Crawl Stats. | Medium |
| Duplicate hostname làm Google cần hợp nhất URL | F01 đã xác minh hai host public, 22/24 thiếu canonical, query biến thể. Google-selected canonical chưa biết. | Low–Medium |
| Server lỗi lúc crawl trong quá khứ | F02 tái hiện 500 trên tag fallback, logs có lỗi thật. Tất cả URL sitemap hiện 200, chưa biết 5xx lịch sử Googlebot. | Low |
| Nội dung listing/tag/placeholder làm nhiều URL có giá trị thấp | F03/F05 được xác minh, nhưng GSC báo 24 URL từ sitemap. Chưa có mapping 19/5 vào từng route hoặc đánh giá chất lượng từ Google. | Low |
| Lastmod và tín hiệu cập nhật kém | F04, homepage đã thay đổi sau lần crawl GSC báo. Sitemap vẫn đọc thành công, tín hiệu chỉ hỗ trợ discovery. | Low |
| Google chưa đánh giá đủ giá trị hoặc có duplicate ngoài website | Bài viết có nội dung đầy đủ, ví dụ, code, tác giả; chưa có phân tích toàn bộ phiên bản bài đăng bên ngoài và Google-selected canonical. | Undetermined |
| Block robots/noindex, CSR shell, soft 404 toàn bộ article | 24/24 HTTP 200, 16/16 body đầy đủ, robots allow và GSC Live Inspection thành công. Không có dấu hiệu hiện tại trong mẫu. | Low |
| Manual action, security issue hoặc removal trong GSC, property sai | Chưa có dữ liệu các báo cáo account-specific. | Undetermined |

Các trạng thái Discovered và Crawled cần điều tra riêng. Website chỉ có 24 sitemap URL, dù tập linkable lớn hơn, nên
chưa có cơ sở xác định crawl budget theo quy mô là nguyên nhân. Cần xem 5xx, thời gian đáp ứng, host availability và
crawl demand trong [Crawl Stats][g-crawl-stats] và [crawl budget guidance][g-budget].

### 4.1. External references đã kiểm chứng

Các trang sau được GET ẩn danh HTTP 200 và parse anchor href thực tế trong HTML:

| Trang ngoài website | Link tới portfolio | rel |
| --- | --- | --- |
| [GitHub hoc081098](https://github.com/hoc081098) | homepage, /articles, /series/from-domain-to-production, /articles/kotlin-flow-race-amb-operator | nofollow hoặc nofollow me |
| [GitHub profile README repository](https://github.com/hoc081098/hoc081098) | Cùng các link từ README ở trên | nofollow |
| [GitHub st-hocnguyen](https://github.com/st-hocnguyen) | homepage | nofollow me |
| [pub.dev publisher](https://pub.dev/publishers/hoc081098.dev/packages) | homepage | ugc |

Các external references này tồn tại. Google thường không follow các link với qualification này, nhưng URL vẫn có thể
được tìm thấy từ nguồn khác. Chưa có backlink inventory, traffic, Google link discovery hoặc chỉ số authority đã
kiểm chứng. Dùng [GSC Links report][g-links-report] để xem nguồn Google biết, và giữ liên kết tự nhiên trong các tài
liệu/project thực sự có quan hệ với portfolio. [Qualify outbound links][g-outbound].

## 5. Findings classified by severity

| Severity | Finding | Số lượng |
| --- | --- | ---: |
| Critical | Chưa có blocker toàn site được xác minh | 0 |
| High | F01 duplicate host/canonical; F02 runtime 500 của unknown tag | 2 |
| Medium | F03 tag indexing policy; F04 sitemap lastmod; F05 placeholder; F06 SSR cache/latency | 4 |
| Low | F07 multilingual metadata; F08 OG/JSON-LD; F09 RSS; F10 semantic headings | 4 |
| Pass | F11 raw HTML/metadata; F12 internal linking; F13 robots/redirects; F14 Vercel; F15 mobile | 5 |

Severity phản ánh mức độ ưu tiên kỹ thuật và khả năng cải thiện tính nhất quán, crawlability hoặc reliability. Nó không
là chỉ số xác suất Google sẽ index sau khi sửa.

## 6. Recommended fixes ordered by priority

1. **P0 — Thu thập baseline GSC và log.** Export danh sách chính xác 19/5 URL, property scope, URL Inspection Google Index
   mode, crawl stats và manual/security/removals để so sánh sau thay đổi.
2. **P1 — Sửa F01 và F02.** Hợp nhất production host, canonical theo từng route và tránh runtime fallback 500 cho
   slug chưa tồn tại. Đây là hai lỗi có bằng chứng trực tiếp từ production và có thể kiểm tra bằng HTTP.
3. **P2 — Sửa F03, F04, F05.** Xác định chính sách index cho tag/placeholder, làm sitemap match tập URL có giá trị index,
   lastmod chính xác từ source.
4. **P3 — Sửa F07, F08, F09, F10.** Metadata ngôn ngữ cho các phiên bản tương ứng, structured data, social/RSS consistency
   và semantic hierarchy khi biên tập bài.
5. **P4 — Đánh giá F06 theo dữ liệu.** Chỉ thay đổi SSR/SSG strategy hoặc caching nếu telemetry cho thấy cải thiện
   reliability hoặc performance đáng kể. Cân nhắc nghiên cứu nội dung và backlink dựa trên GSC.

Những sửa chữa P1–P3 có thể làm bằng Next.js metadata API, route segment config và cấu hình domain sẵn có của Vercel.

## 7. Proposed implementation plan

Các bước này là đề xuất để review trước khi implementation.

| Phase | Thay đổi nhỏ, cụ thể | Acceptance criteria |
| --- | --- | --- |
| Baseline | Lưu GSC export và snapshot Vercel logs; định nghĩa tập URL indexable gồm homepage, About, Projects, Uses, Articles, Series và 16 bài | Mỗi URL sitemap được map vào trạng thái GSC hiện tại; ghi ngày crawl/index và canonical khi có |
| A — Preferred URLs | Dùng một site origin từ env/fallback trong metadata/robots/sitemap; tạo metadata canonical theo route từ slug chính xác; thêm redirect public alias ở Vercel hoặc host-based redirect có giới hạn host | 24 canonical đúng, 301/308 alias tới custom giữ path; không loop, canonical không trỏ homepage cho article |
| B — Status codes | Thử dynamicParams=false cho tags/series; nếu runtime cần fallback thì sửa discovery/trace | Production preview/production valid tags 200, nonexistent tags/series 404; không có 5xx khi gọi trực tiếp |
| C — Sitemap và discovery | Xác định tag/placeholder index policy, dùng metadata noindex khi cần; sửa lastmod; giữ link article index/series | Sitemap chỉ chứa URL 200 được chủ đích index, không orphan bài viết; ngày cập nhật chính xác |
| D — Content metadata | BlogPosting JSON-LD từ Article, author URL rõ ràng, OG URL, RSS alternate, reciprocal hreflang cho Union Types, semantic H2/H3 cho Type Constructor | Raw HTML có metadata đúng, JSON-LD parse được, feed đầy đủ, UI/TOC/deep link vẫn hoạt động |
| E — Measure | Chạy browser/HTTP regression và kiểm tra GSC theo các lần crawl mới; tối ưu SSR nếu dữ liệu chứng minh cần thiết | Log, crawl timing và status ổn định; quan sát index coverage theo URL và timestamp |

Gợi ý file change surface theo phase:

- A: `src/data/metadata.ts`, `src/app/layout.tsx`, các route `page.tsx`, metadata ở 16 `page.mdx`,
  `src/app/sitemap.ts`, `src/app/robots.ts`; Vercel Domains/redirect configuration.
- B: `src/app/tags/[tag]/page.tsx`, `src/app/series/[series]/page.tsx`; chỉ đổi `next.config.mjs` hoặc
  `src/lib/articles.ts` nếu cần runtime fallback.
- C: `src/app/sitemap.ts`, tag, speaking, thank-you route metadata.
- D: `src/components/ArticleLayout.tsx` hoặc server wrapper, `src/data/metadata.ts`, cặp MDX Union Types,
  Type Constructor MDX, `src/app/feed.xml/route.ts`.

Cần giữ `data-mdx-content` và route slug hiện tại để tránh ảnh hưởng RSS, links đã chia sẻ và TOC anchors.

## 8. Verification and regression testing plan

### 8.1. Reproduce HTTP and build checks

Dùng các lệnh GET để lấy HTML và headers trước JavaScript. Chạy trên preview và production khi triển khai.

```sh
NEXT_PUBLIC_SITE_URL=https://portfolio.hoc081098.dev pnpm build
NEXT_PUBLIC_SITE_URL=https://portfolio.hoc081098.dev pnpm start --hostname 127.0.0.1 --port 3187

curl -sS -D /tmp/home.headers -o /tmp/home.html https://portfolio.hoc081098.dev/
curl -sS -D /tmp/article.headers -o /tmp/article.html \
  https://portfolio.hoc081098.dev/articles/clean-architecture-performance-complexity-tradeoffs
curl -sS https://portfolio.hoc081098.dev/robots.txt
curl -sS https://portfolio.hoc081098.dev/sitemap.xml

curl -sS -D - -o /dev/null https://hoc081098-portfolio-website.vercel.app/articles/
curl -sS -D - -o /dev/null https://portfolio.hoc081098.dev/tags/does-not-exist-seo-audit
curl -sS -D - -o /dev/null https://portfolio.hoc081098.dev/articles/does-not-exist-seo-audit
```

Local start chạy riêng một terminal. Trong audit dùng Cheerio có sẵn để parse HTML/XML và SHA-256 của normalized text,
so sánh response thực tế giữa hai môi trường.

| Test | Expected result sau khi sửa |
| --- | --- |
| HTTP GET tất cả sitemap URL | 200, content-type text/html, một canonical tuyệt đối đúng URL, unique title/description |
| Sitemap XML | Parse thành công, không duplicate/redirect/noindex entries, lastmod đáng tin cậy |
| Canonical host và query / slash variants | Alias 301/308 về custom, query không đổi canonical, URL sạch 200, không redirect loop |
| Googlebot UA sample | HTTP 200, same primary text/title/robots, không bị challenge |
| Unknown routes (root, article, tag, series) | 404, không 5xx/200 error page |
| Resource URLs | CSS, JS, optimized ảnh cần thiết trả 200 đúng content-type |
| Raw DOM | Main article content, H1, H2/H3/link, date/author có sẵn trước JS |
| Graph traversal | Tất cả bài sitemap reachable từ homepage bằng href |
| RSS | XML 200, đúng item count, content:encoded chỉ chứa MDX chính |
| JSON-LD/hreflang (nếu thêm) | Parse được, dữ liệu đúng và reciprocal alternate EN/VI |

### 8.2. Browser testing

- Desktop 1440 px, mobile 390 px và một số viewport hẹp hơn. Kiểm tra bài có code block và ảnh.
- JS on/off để xác nhận primary content và links. Kiểm tra client link từ homepage/index, direct article URL, fragment
  và back/forward; TOC, active heading, dark mode và series navigation.
- Đo nhiều lần trên mobile CPU/network throttle hoặc Lighthouse, giữ lab results tách biệt với field results.
- Chạy `pnpm lint` và `pnpm build` trong implementation. Audit lần này chạy build, không thay đổi ESLint config để
  đánh giá SEO. Các bài MDX hiện render được trên local production build.

### 8.3. Google Search Console sau khi deploy đã được duyệt

1. Kiểm tra sitemap processing và số URL được phát hiện. Nếu sitemap đổi, submit lại sitemap URL.
2. Chạy Live Inspection cho homepage, Clean Architecture, Aggregate và một bài trước đây thuộc Crawled.
   So sánh rendered HTML, canonical, robots và screenshot với raw response.
3. Request indexing cho vài URL ưu tiên sau khi kiểm tra thành công. Theo dõi timestamp crawl tiếp theo và tab Google
   Index; không gửi yêu cầu hàng loạt lặp đi lặp lại. [Request recrawl][g-recrawl].
4. Theo dõi Page Indexing theo từng URL và phân nhóm 19 Discovered/5 Crawled sau mỗi lần báo cáo được refresh.
5. Đối chiếu Google-selected canonical, duplicate/soft 404 categories, host status, 4xx/5xx, crawl response time.
6. Nếu Google vẫn chưa index sau các lượt crawl mới, đánh giá tiếp content originality, natural references, canonical
   selection và các báo cáo account-specific. Nếu lỗi indexing bất thường kéo dài sau điều tra, xem kênh
   escalation trong [Page Indexing report][g-index-report].

Tiêu chí kỹ thuật thành công là responses, canonicals, sitemap và nội dung thỏa các invariant kiểm thử. Tiêu chí
thành công về Search là Google index các URL có chủ đích và có dữ liệu crawl mới. Hai tiêu chí phải được đo riêng.

## 9. Questions or uncertainties requiring further investigation

1. GSC property đang dùng URL-prefix custom domain hay Domain property? Có dữ liệu của public Vercel alias không?
2. Danh sách chính xác 19 URL Discovered và 5 URL Crawled là gì? Chúng có khớp từng URL sitemap hiện tại không?
3. Google Index (khác live test) của homepage và những URL Crawled hiển thị last crawl, Google-selected canonical,
   referring page, sitemap và trạng thái cụ thể ra sao?
4. Crawl Stats trong khoảng dữ liệu còn được cung cấp ghi nhận host availability, 5xx/429, response time, Googlebot
   loại nào và crawl by purpose thế nào? Vercel runtime log lúc audit chỉ xác minh lỗi tag mới phát sinh.
5. GSC Manual Actions, Security Issues hoặc Removals có ghi nhận gì không?
6. Có URL nào đã được Google chọn bản canonical bên ngoài, ví dụ bài từng đăng trên Medium hoặc platform khác?
   So sánh bài theo từng cặp và xác định chính sách cross-post khi có bằng chứng.
7. Site có chủ đích index trang tag nào, hoặc trang Speaking/Thank You có workflow thực dùng nào?
8. Có dữ liệu GSC Links, Core Web Vitals hoặc Vercel Speed Insights field metrics không? Lab test hiện tại chưa đại
   diện field performance và số lượng backlink.
9. Cần xác minh production preview sau sửa F02 để biết dynamic fallback có bị loại bỏ đúng hay cần cải thiện file tracing.

## Appendix A — Sitemap inventory và raw HTML evidence

Toàn bộ URL cùng custom domain `https://portfolio.hoc081098.dev`. Word count là normalized text theo whitespace,
có thể bao gồm code; chỉ dùng để xác minh nội dung có sẵn, không phải chỉ số chất lượng của Google.

| URL path | HTTP | Main/MDX words | Canonical hiện tại |
| --- | ---: | ---: | --- |
| / | 200 | 837 | Thiếu |
| /about | 200 | 153 | Thiếu |
| /articles | 200 | 553 | Thiếu |
| /projects | 200 | 1.233 | Thiếu |
| /uses | 200 | 210 | Thiếu |
| /series | 200 | 65 | Thiếu |
| /series/from-domain-to-production | 200 | 115 | Đúng |
| /series/type-constructor-hkt-typeclasses | 200 | 76 | Đúng |
| /articles/ddd-aggregate-transactional-consistency-boundary | 200 | 1.524 | Thiếu |
| /articles/ddd-rich-domain-model-invariant-behavior | 200 | 1.128 | Thiếu |
| /articles/ddd-entity-value-object-aggregate-root | 200 | 1.391 | Thiếu |
| /articles/dart-null-dynamic | 200 | 1.340 | Thiếu |
| /articles/type-constructor-and-kind | 200 | 1.000 | Thiếu |
| /articles/kotlin-flow-race-amb-operator | 200 | 781 | Thiếu |
| /articles/clean-architecture-performance-complexity-tradeoffs | 200 | 2.984 | Thiếu |
| /articles/result-flatmaperror-recovery | 200 | 2.215 | Thiếu |
| /articles/kotlin-arraydeque-under-the-hood | 200 | 3.564 | Thiếu |
| /articles/kleisli-note | 200 | 541 | Thiếu |
| /articles/csharp-union-types | 200 | 991 | Thiếu |
| /articles/csharp-union-types-vi | 200 | 1.037 | Thiếu |
| /articles/rate-limiting-strategies | 200 | 1.145 | Thiếu |
| /articles/jetpack-compose-dp-class | 200 | 808 | Thiếu |
| /articles/rx-subject-sync | 200 | 1.036 | Thiếu |
| /articles/grouping-in-kotlin | 200 | 894 | Thiếu |

Mỗi URL trên có đúng một H1 và title/description riêng trong raw HTML. 62 URL tag cũng có title/description riêng
và nội dung khớp với local build.

## Appendix B — HTTP evidence đại diện

Production GET dùng desktop UA và Googlebot smartphone UA mô phỏng (user agent có danh định Googlebot, không
xác thực IP). Lấy response qua curl khoảng 23:01–23:03 UTC+7 ngày 20/12/2026.

| Request | Status | Header/target |
| --- | ---: | --- |
| http://portfolio.hoc081098.dev/ | 308 | https://portfolio.hoc081098.dev/ |
| https://portfolio.hoc081098.dev/ | 200 | Vercel, cache HIT, HSTS max-age=63072000 |
| /articles/ | 308 | /articles |
| /articles/clean-architecture-performance-complexity-tradeoffs/ | 308 | /articles/clean-architecture-performance-complexity-tradeoffs |
| /series/from-kotlin-to-dotnet-backend | 308 | /series/from-domain-to-production |
| /articles/from-kotlin-to-dotnet-backend-01-entities | 308 | /articles/ddd-entity-value-object-aggregate-root |
| /articles/clean-architecture-performance-complexity-tradeoffs?utm_source=seo-audit | 200 | Cùng nội dung, thiếu canonical |
| /articles/CLEAN-ARCHITECTURE-PERFORMANCE-COMPLEXITY-TRADEOFFS | 404 | meta robots noindex |
| /does-not-exist-seo-audit | 404 | meta robots noindex |
| /articles/does-not-exist-seo-audit | 404 | meta robots noindex |
| /series/does-not-exist-seo-audit | 404 | meta robots noindex |
| /tags/does-not-exist-seo-audit | 500 | x-matched-path: /500 |
| /tags/seo-audit-missing-second | 500 | x-matched-path: /500 |
| https://hoc081098-portfolio-website.vercel.app/ | 200 | Cùng main text với custom domain, indexable theo directive hiện tại |

Production URL inspection ngoài sitemap có phạm vi route đại diện, không quét vô hạn các URL giả. Giá trị
x-vercel-cache/age và timing là snapshot có thể thay đổi theo request.

### Sources

Các tài liệu dưới đây là nguồn chính thức để đối chiếu các nhận định trong báo cáo, được tham chiếu sát từng finding.
Phần evidence của repo/production đến từ kết quả kiểm tra thực tế trong audit.

[g-technical]: https://developers.google.com/search/docs/essentials/technical
[g-how]: https://developers.google.com/search/docs/fundamentals/how-search-works
[g-index-report]: https://support.google.com/webmasters/answer/7440203?hl=en
[g-inspection]: https://support.google.com/webmasters/answer/9012289?hl=en
[g-js]: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
[g-canonical]: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
[g-http]: https://developers.google.com/crawling/docs/troubleshooting/http-status-codes
[g-sitemap-overview]: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
[g-robots-meta]: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
[g-sitemap]: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
[g-soft404]: https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors
[g-budget]: https://developers.google.com/crawling/docs/crawl-budget
[g-localized]: https://developers.google.com/search/docs/specialty/international/localized-versions
[g-language]: https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
[g-article]: https://developers.google.com/search/docs/appearance/structured-data/article
[g-structured]: https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
[g-starter]: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
[g-title]: https://developers.google.com/search/docs/appearance/title-link
[g-snippet]: https://developers.google.com/search/docs/appearance/snippet
[g-links]: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
[g-redirects]: https://developers.google.com/search/docs/crawling-indexing/301-redirects
[g-robots]: https://developers.google.com/search/docs/crawling-indexing/robots/intro
[g-verify-bot]: https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot
[g-crawl-errors]: https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors
[g-mobile]: https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing
[g-cwv]: https://developers.google.com/search/docs/appearance/core-web-vitals
[g-crawl-stats]: https://support.google.com/webmasters/answer/9679690
[g-links-report]: https://support.google.com/webmasters/answer/9049606
[g-outbound]: https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
[g-recrawl]: https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
[n-segment]: https://nextjs.org/docs/14/app/api-reference/file-conventions/route-segment-config

## 10. P1/P2 implementation status

Các finding ở phần 3–5 mô tả baseline production trước khi triển khai. Phần này ghi lại các thay đổi và kết quả
regression của phiên bản đang triển khai.

| Finding | Implementation | Local verification |
| --- | --- | --- |
| F01 | Next.js host-scoped permanent redirect cho public Vercel alias, canonical riêng cho 24 indexable pages, shared site origin và RSS alternates | PASS, host override HTTP 308 giữ nguyên path/query; canonical equivalent với sitemap |
| F02 | Tags và series dùng `dynamicParams = false` để slug ngoài tập build trả 404 | PASS, unknown tag/series 404, 62 tags và 2 series hợp lệ 200 |
| F03 | Tất cả tag hiện đóng vai trò filter và dùng `noindex, follow`, giữ nội dung/link và ngoài sitemap | PASS, 62/62 tags có noindex, có article links |
| F04 | Homepage/index dùng ngày cập nhật nội dung và các bài liên quan; static pages dùng mốc Git có thay đổi nội dung; series có lastUpdatedAt riêng | PASS, 16 article dates khớp source, homepage/index/series dates được kiểm tra |
| F05 | Speaking và Thank You dùng `noindex, follow`, vẫn trả 200 | PASS, hai trang hoạt động, ngoài sitemap |

### Implementation details

- [src/lib/site-url.ts](src/lib/site-url.ts) chuẩn hóa site origin. [src/data/metadata.ts](src/data/metadata.ts)
  cung cấp `pageAlternates(path)` để canonical và RSS alternate cùng tồn tại. MDX mới cần gọi helper với slug
  tương ứng. Homepage canonical được Next.js 14 serialize không có dấu slash cuối, hai biểu diễn root cùng tuyệt đối
  hóa thành `https://portfolio.hoc081098.dev/`.
- [next.config.mjs](next.config.mjs) dùng điều kiện host chính xác cho `hoc081098-portfolio-website.vercel.app`.
  Các deployment/branch preview hostname khác tiếp tục phục vụ ứng dụng.
- [src/app/sitemap.ts](src/app/sitemap.ts) lấy static content timestamps từ các commit đã xác minh.
  Homepage `c249b63` (11/08/2026 UTC), About `a127d51` (12/08/2026 UTC),
  Projects `89c2842` (09/08/2026 UTC), Uses `28e79d2` (26/07/2026 UTC),
  article index `38232f6` (06/08/2026 UTC).
  Series metadata ghi ngày thay đổi title/description/order trong [src/data/article-series.ts](src/data/article-series.ts),
  đối chiếu `f8a028d` và `a927ced`. Ngày article hiện có được giữ nguyên.
- `pnpm lint` dùng [cấu hình ESLint Next.js](.eslintrc.json). Bốn dấu nháy JSX có sẵn ở About/Uses được encode
  để lint qua, nội dung hiển thị giữ nguyên.
- [scripts/seo-http.test.mjs](scripts/seo-http.test.mjs) dùng Node test runner và Cheerio đã có trong repository.
  Không thêm dependency; `pnpm test:seo` chạy trên Next.js production build đang hoạt động.

### Local verification

```sh
pnpm lint
NEXT_PUBLIC_SITE_URL=https://portfolio.hoc081098.dev pnpm build
NEXT_PUBLIC_SITE_URL=https://portfolio.hoc081098.dev pnpm start --hostname 127.0.0.1 --port 3187
SEO_TEST_BASE_URL=http://127.0.0.1:3187 pnpm test:seo
```

- Lint: pass, không warning/error ESLint.
- Build: pass, 95 mục static generation, giữ hybrid SSG/SSR như baseline.
- HTTP regression: 6/6 test groups pass, gồm sitemap/canonical/RSS alternate, lastmod, tag/placeholder noindex,
  404/legacy redirects, alias host 308, robots và RSS full content.
- Alias đã được kiểm tra bằng HTTP Host header tại local (root, article, feed, query có khoảng trắng và duplicate key).
  Custom hostname và simulated preview hostname trả 200. Việc xác minh alias public thật cần thực hiện sau khi
  production nhận phiên bản đã kiểm tra.
- Normalized main/article text hash khớp 86/86 trang production baseline. Chrome desktop và mobile đều kiểm tra thành
  công tag navigation, direct heading URL và TOC link.

### Vercel preview status

Preview đầu tiên từ commit `26c00ac`, deployment `dpl_GHpuoWNVk5ttiubN9UQ98Lvv2t54`, READY. HTTP tests xác thực
qua share link tạm được chủ website cho phép xác nhận 24 canonical/RSS alternates, lastmod, 62 tag noindex,
placeholder noindex và unknown tag/series HTTP 404. Alias thật chỉ được kiểm tra sau production deployment.

RSS `/feed.xml` trên preview trả 500. Runtime log ghi nhận assertion lỗi khi không tìm thấy article HTML trong lần
self-fetch. Vercel Authentication yêu cầu cookie từ request hiện tại cho server-side fetch cùng origin.
Đã sửa route RSS chuyển tiếp cookie cùng origin trong preview, xử lý rõ non-2xx và dùng private/no-store cache
trên preview. [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection).

Local lint/build và 6/6 HTTP regression groups tiếp tục pass sau bản sửa RSS.

### Final preview verification

| Item | Result |
| --- | --- |
| Preview | [Vercel preview](https://hoc081098-portfolio-website-bemqcnsu7-hoc081098s-projects.vercel.app/) |
| Deployment | `dpl_ScwU2TM5uXcY6nt3bH28WNpD8Fp8`, READY |
| Application commit | `91b95327cc80633d0686d783a74cc70b570e8e08` |
| Verification time | 21/12/2026 UTC |
| Access protection | Anonymous request 302, authorized homepage 200 with `X-Robots-Tag: noindex` from Vercel |
| Sitemap and metadata | PASS, 24 canonical pages, unique URL, RSS alternate preserved |
| Lastmod | PASS, article dates match source and listing/static page dates pass assertions |
| Tag and placeholder policy | PASS, 62 tag routes and 2 placeholder routes still return 200 with noindex |
| Unknown routes | PASS, tag, series, article and unknown root path return 404 |
| Legacy redirects | PASS, 308, query retained |
| RSS | PASS, HTTP 200, 16 complete items and canonical links, `private, no-store` on preview |
| Visible content | PASS, 86/86 normalized main/article text hashes match baseline production |
| Regression suite | 5 pass, 0 fail, 1 skip (actual production alias test) |

The local alias test passed with a Host header simulating the public Vercel hostname. During preview verification,
the public alias was still routed to the previous production deployment. Live alias testing was deferred until the
production release and is recorded below. Preview authentication remains enabled.

### Production release verification

Fast-forward merge `hoc/seo-indexing-fixes` vào `main`, từ `35ba980` đến `967058d`. Vercel Git integration
triển khai production tự động. Đã xác minh deployment READY và custom/public Vercel domains được gán vào deployment mới.

| Item | Result |
| --- | --- |
| Deployment | [`dpl_8WupDhioTFnT2ALmMNMQESHocwg7`](https://vercel.com/hoc081098s-projects/hoc081098-portfolio-website/8WupDhioTFnT2ALmMNMQESHocwg7), READY |
| Application commit | `967058dec1a3a947f706172fce3451d1ffc0a21a` |
| Verification time | 21/12/2026 UTC |
| Custom domain | `https://portfolio.hoc081098.dev/`, HTTP 200 |
| Production Vercel alias | HTTP 308 về custom domain cho root, article và feed, giữ nguyên path và query |
| Sitemap/canonical/RSS alternate | PASS, 24 indexable URL trả 200, canonical đúng theo URL |
| Lastmod | PASS, 16 article dates khớp MDX metadata, ngày static/listing/series thỏa assertions |
| Tag và placeholder | PASS, 62 tag pages và 2 placeholder pages trả HTTP 200 với `noindex, follow`, vẫn có nội dung |
| Unknown routes | PASS, unknown tag/series/article/root HTTP 404 |
| Existing redirects | PASS, HTTP 308, giữ query |
| Robots và RSS | PASS, `/feed.xml` HTTP 200 `application/xml`, đủ 16 article bodies và canonical links |
| Visible content | PASS, 86/86 normalized main/article text hashes khớp production baseline trước sửa |
| HTTP regression suite | PASS, 6/6 groups, 0 fail, 0 skip |

Lệnh regression chạy trực tiếp trên production:

```sh
SEO_TEST_BASE_URL=https://portfolio.hoc081098.dev \
  SEO_TEST_ALIAS_ORIGIN=https://hoc081098-portfolio-website.vercel.app pnpm test:seo
```

HTTP evidence của production alias sau phát hành:

| Request path trên public Vercel hostname | Status | Location trên custom domain |
| --- | ---: | --- |
| `/` | 308 | `/` |
| `/articles/clean-architecture-performance-complexity-tradeoffs` | 308 | `/articles/clean-architecture-performance-complexity-tradeoffs` |
| `/feed.xml` | 308 | `/feed.xml` |

Cả ba request giữ nguyên query `?utm_source=seo-test&value=one%20two&value=three`. Unknown tag và series đã được
kiểm tra riêng bằng slug từ audit ban đầu, đều trả 404 với meta noindex. Production RSS hoạt động bình thường.

### Remaining uncertainties and post-deployment follow-up

- F01–F05 đã phát hành và kiểm chứng bằng HTTP production. Main page, bài viết, article/series index tiếp tục cho index,
  tag pages vẫn dùng được như filter và placeholder/confirmation pages được loại khỏi indexing theo chủ đích.
- Submit sitemap và request indexing trong Google Search Console được để lại cho ngày hôm sau theo yêu cầu chủ website.
  Sau đó đối chiếu Google Index Inspection, Page Indexing và Crawl Stats với baseline ngày 14/12/2026.
- Cần theo dõi GSC để xác nhận Google đọc canonical, noindex và lastmod mới. Các trạng thái Google-selected canonical,
  actual crawl time và index coverage chưa được xác minh sau phát hành.
- Các finding F06–F10 ngoài phạm vi P1/P2 tiếp tục giữ trong báo cáo. Nguyên nhân chính của 0 indexed vẫn chưa được
  xác định. Cần Page Indexing export theo URL, Google Index Inspection, Google-selected canonical và Crawl Stats.
- Canonical, sitemap và noindex là các tín hiệu có thể kiểm tra trực tiếp. Kết quả Google indexing cần được đo sau khi
  Google crawl và xử lý lại URL bằng dữ liệu GSC.
