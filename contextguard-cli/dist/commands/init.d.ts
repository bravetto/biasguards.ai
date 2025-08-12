/**
 * ContextGuard Init Command
 * Initialize BiasGuard context engineering in any project
 */
interface InitOptions {
    framework?: string;
    type?: string;
    force?: boolean;
}
export declare function initProject(options: InitOptions): Promise<void>;
export {};
//# sourceMappingURL=init.d.ts.map