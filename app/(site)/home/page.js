import { StartForm } from "@/components/start-form";
import Link from "next/link";

export const metadata = {
    title: "Certple - 简单快速的申请免费 TLS/SSL 证书"
};



const Hr = () => (<div className="my-16 border-t w-[75%] mx-auto" />);

const Paragraph = ({ title, p, noMarginTop }) => (
    <div className={`space-y-3${noMarginTop ? "" : " pt-3"}`}>
        <p className="text-2xl font-serif font-bold">{title}</p>
        {Array.isArray(p) ? p.map((value, index) => (
            <p key={index}><span className="font-mono">{index + 1}.</span> {value}</p>
        )) : p}
    </div>
);



export default function HomePage() {
    return (
        <section className="mx-auto max-w-2xl py-6 sm:py-12">

            <div className="mb-6 font-serif">
                <p className="text-muted text-xs">原名 ZSEncrypt</p>
                <p className="text-4xl font-bold">Certple</p>
            </div>

            <h1 className="mb-6 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
                简单快速的，
                <br />
                申请免费 TLS/SSL 证书
            </h1>

            <div>
                <StartForm />
            </div>

            <Hr />

            <div className="space-y-3">
                <p>Certple 的目的是提供一个简单快速申请有效 TLS/SSL 证书的开源客户端，快速为您的站点提供 TLS/SSL 加密层(HTTPS)，而不是 ACME 自动化。</p>

                <p>支持 单域名证书、多域名证书 和 通配符证书，一切来自 <Link className="link underline" href="https://letsencrypt.org/" target="_blank" rel="noopener noreferrer">Let's Encrypt</Link> !</p>

                <iframe
                    src="//player.bilibili.com/player.html?isOutside=true&amp;aid=113646394934724&amp;bvid=BV1KRBuYrEjo&amp;cid=27326941466&amp;p=1"
                    allowFullScreen={false}
                    style={{
                        width: "100%",
                        height: "20rem",
                        border: "1px solid rgb(0, 0, 0)",
                    }}
                />

                <Paragraph
                    title="立即开始"
                    p={[
                        "您需要有对 域名权威 DNS 服务器 的访问权限 或 文件控制 权限。因为 CA 需要验证您对域名的所有权，这是必须的。",
                        "一个 电子邮箱 来接收域名过期邮件。",
                        <>点击 <Link className="link underline" href="/">申请证书</Link> 开始。</>
                    ]}
                />

                <Paragraph
                    title="相关链接"
                    p={[
                        <Link className="link underline" href="/docs/#极速续期">文档 - 极速续期</Link>,
                        <Link className="link underline" href="/docs/#域名输入格式示例">文档 - 域名输入格式示例</Link>,
                        <Link className="link underline" href="/manage/">证书管理</Link>,
                        <a className="link underline" href="https://zeoseven.com/#about" target="_blank">关于 ZeoSeven</a>,
                    ]}
                />
            </div>

            <Hr />

            <div className="space-y-3">

                <Paragraph
                    title="免费"
                    noMarginTop={true}
                    p="Certple 从不提供商业证书，只提供简单的 Let's Encrypt DV 证书。"
                />

                <Paragraph
                    title="简单而快速"
                    p="只需使用 DNS 方式 或 文件方式 验证域名所有权并提供一个电子邮箱获取域名过期邮件即可。 ACME 账户私钥、证书私钥 等都将自动生成、记忆和处理。"
                />

                <Paragraph
                    title="安全"
                    p={<>一切数据通过本地的 localStorage 存储，不会上传到 ZeoSeven 的服务器，可通过 <Link className="link underline" href="/settings/">设置</Link> 查阅。</>}
                />

            </div>
        </section>
    );
}
