export function PageHeader({ title, info, actions }) {
    return (
        <header className="mb-8 lg:mb-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
                    {title}
                </h1>
                {actions ? <div className="shrink-0">{actions}</div> : null}
            </div>
            {info ? (
                <div className="pt-2 text-sm">
                    {info}
                </div>
            ) : null}
        </header>
    );
}
