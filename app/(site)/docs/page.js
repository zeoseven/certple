import { Card, Link } from "@heroui/react";
import { PageHeader } from "@/components/page-header";



export const metadata = {
    title: "Certple 文档"
};

function Code({ children }) {
    return (
        <code className="mx-2 rounded bg-surface-secondary text-foreground font-medium px-2 py-0.5 font-mono text-xs">{children}</code>
    )
}

function Pre({ children }) {
    return (
        <pre className="px-6 py-3 font-medium overflow-x-auto rounded-xl border border-border/60 bg-surface-secondary/60 font-mono text-xs leading-6 text-foreground">
            {children}
        </pre>
    );
}

function Section({ id, title, children }) {
    return (
        <section className="space-y-3" id={id}>
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                <a className="text-accent/70 no-underline hover:text-accent" href={`#${id}`}>
                    #
                </a>
                {title}
            </h2>
            <div className="space-y-3 text-sm leading-7 text-muted">{children}</div>
        </section>
    );
}

export default function DocsPage() {
    return (
        <>
            <PageHeader title="文档" />

            <div>
                <article className="max-w-3xl space-y-10">
                    <Section id="首次申请证书" title="首次申请证书">
                        <p>
                            在「申请证书」页面填写域名与邮箱后，Certple 会通过 Let&apos;s Encrypt 在本地生成密钥、
                            注册 ACME 账户并创建订单。首次申请需要完成一次域名所有权验证，证书有效期为 90 天。
                        </p>
                        <p>
                            域名越少验证越快。通配符证书通常只需要两条 TXT 记录，而多域名证书需要为每个域名
                            分别添加记录，因此子域名较多时优先选择通配符证书。
                        </p>
                    </Section>

                    <Section id="域名" title="域名">
                        <p>
                            多个域名以<strong className="text-foreground">英文逗号</strong>分隔，例如
                            <Code>
                                example.org, *.example.org
                            </Code>
                            。Certple 会自动去除重复项并统一为小写。
                        </p>
                        <p>
                            通配符 <Code>*</Code> 只能出现在最左侧，并且只能覆盖一段
                            域名。例如 <Code>*.example.org</Code> 可以覆盖
                            <Code>blog.example.org</Code>，但不会覆盖
                            <Code>pan.blog.example.org</Code>。
                        </p>
                    </Section>

                    <Section id="域名格式示例" title="域名格式示例">
                        <p>只覆盖主域名与 Certple 子域名：</p>
                        <Pre>zeoseven.com, certple.zeoseven.com</Pre>
                        <p>覆盖所有子域名（推荐）：</p>
                        <Pre>zeoseven.com, *.zeoseven.com</Pre>
                        <p>如果需要覆盖多级子域，需要为每一级分别添加通配符：</p>
                        <Pre>zeoseven.com, *.zeoseven.com, *.blog.zeoseven.com</Pre>
                        <p>
                            <Code>*.*.zeoseven.com</Code> 这种写法无效，证书中的
                            通配符每段域名最多出现一次。
                        </p>
                    </Section>

                    <Section id="高级选项" title="高级选项">
                        <p>
                            证书私钥默认使用 <strong className="text-foreground">ECC P-256</strong>，它的安全性与效率
                            都更好。如果目标服务器或旧客户端不支持 ECC，可以选择 RSA 2048。也可以粘贴已有的
                            PKCS#8 / PKCS#1 私钥。
                        </p>
                        <p>
                            ACME 账户私钥代表你在 Let&apos;s Encrypt 的账户身份。默认由 Certple 生成并保存在
                            localStorage，下次续期会自动复用；如果更换浏览器，可以在「设置」中导出再导入。
                        </p>
                    </Section>

                    <Section id="验证域名所有权" title="验证域名所有权">
                        <p>
                            Certple 支持两种验证方式：
                            <strong className="text-foreground">DNS 记录验证（dns-01）</strong> 与
                            <strong className="text-foreground">文件验证（http-01）</strong>。通常 DNS 方式更稳妥，
                            因为它不依赖站点服务器的可访问性。
                        </p>
                        <p>
                            添加记录后不要立即点击验证。DNS 通常需要几十秒传播，建议等待约 30 秒；如果验证失败并
                            收到新的记录值，需要更新 DNS 后重试。
                        </p>
                    </Section>

                    <Section id="主机记录格式" title="主机记录格式">
                        <p>
                            Certple 会给出完整主机记录，例如
                            <Code>_acme-challenge.example.org</Code>。在 DNS
                            控制台中填写的通常是相对于权威 DNS 根域名的部分：
                        </p>
                        <Pre>完整主机记录 - 权威 DNS 根域名 = 控制台中填写的记录</Pre>
                        <p>
                            Cloudflare、阿里云 DNS 等控制台会自动识别完整主机记录；腾讯云 DNS 等控制台不会，需要手动
                            去掉根域名，否则可能被解析成
                            <Code>_acme-challenge.example.org.example.org</Code>。
                        </p>
                        <p>
                            <strong className="text-foreground">权威 DNS 根域名不一定是注册域名</strong>。例如
                            <Code>sub.eu.org</Code> 可以是一个独立的权威 DNS 域，
                            验证 <Code>www.sub.eu.org</Code> 时应该在控制台填写
                            <Code>_acme-challenge.www</Code>。
                        </p>
                    </Section>

                    <Section id="极速续期" title="极速续期">
                        <p>
                            如果在首次申请后保留 DNS 验证记录，并使用同一个 ACME 账户私钥再次申请相同域名，
                            在一定期限内， Let&apos;s Encrypt 会复用已有验证结果，续期可以在几秒内完成。
                        </p>
                        <p>
                            反之，如果清除了浏览器数据或更换了设备，ACME 账户会变化，即使域名已经验证过，也需要
                            重新添加记录。可以在「设置」中导出数据并在新浏览器导入，以保留账户私钥。
                        </p>
                    </Section>

                    <Section id="数据与隐私" title="数据与隐私">
                        <p>
                            Certple 没有后端。域名、邮箱、账户私钥、证书和私钥都只保存在当前浏览器的
                            localStorage 中，并直接发送给所选 ACME 服务。清除浏览器数据会同时清除这些内容，
                            请在「设置」中定期导出备份。
                        </p>
                    </Section>

                    <Card className="mt-8">
                        <Card.Header>
                            <Card.Title>相关链接</Card.Title>
                        </Card.Header>
                        <Card.Footer className="flex flex-wrap gap-4">
                            <Link className="underline" href="https://letsencrypt.org/zh-cn/docs/" target="_blank" rel="noreferrer noopener">
                                Let&apos;s Encrypt 文档
                                <Link.Icon />
                            </Link>
                            <Link className="underline" href="https://github.com/zeoseven/certple" target="_blank" rel="noreferrer noopener">
                                GitHub 仓库
                                <Link.Icon />
                            </Link>
                        </Card.Footer>
                    </Card>
                </article>
            </div>
        </>
    );
}
