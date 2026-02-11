import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 从环境变量读取端口配置
const BACKEND_PORT = process.env.BACKEND_PORT || '9000';
const FRONTEND_PORT = process.env.FRONTEND_PORT || '9001';

// 从环境变量读取构建配置
const BUILD_TYPE = process.env.BUILD_TYPE || 'preview'; // 'preview' | 'production'
const APP_ID = process.env.APP_ID || '__APP_ID_PLACEHOLDER__'; // 将在创建应用时被替换

// 根据构建类型决定 base 路径
// - 预览构建（preview）: base = '/apps/{APP_ID}/' （用于本地开发和预览）
// - 生产发布（production）: base = '/' （用于独立部署）
const getBasePath = () => {
  if (BUILD_TYPE === 'production') {
    return '/'; // 生产发布不需要 base 前缀
  }
  // 预览构建使用 /apps/{APP_ID}/ 路径
  return `/apps/${APP_ID}/`;
};

/**
 * ElementSelectorLoader 脚本
 * 用于在 iframe 中接收父窗口的元素选择器脚本注入
 */
const elementSelectorLoaderScript = `
<!-- Element Selector Loader (Auto-injected by Vite) -->
<script>
(function() {
  console.log('[ElementSelectorLoader] Initializing...');
  let scriptInjected = false;
  window.addEventListener('message', function(event) {
    if (!event.data || event.data.type !== 'inject-element-selector-script') return;
    if (scriptInjected) { console.log('[ElementSelectorLoader] Script already injected, skipping'); return; }
    console.log('[ElementSelectorLoader] Received script injection request');
    const script = event.data.script;
    if (!script) { console.error('[ElementSelectorLoader] No script content received'); return; }
    try {
      const scriptElement = document.createElement('script');
      scriptElement.id = 'element-selector-injected';
      scriptElement.textContent = script;
      const target = document.head || document.body;
      if (target) {
        target.appendChild(scriptElement);
        scriptInjected = true;
        console.log('[ElementSelectorLoader] Script injected and executed successfully');
        if (window.parent) window.parent.postMessage({ type: 'element-selector-script-injected', success: true }, "*");
      } else {
        console.error('[ElementSelectorLoader] No head or body element found');
      }
    } catch (error) {
      console.error('[ElementSelectorLoader] Failed to inject script:', error);
      if (window.parent) window.parent.postMessage({ type: 'element-selector-script-injected', success: false, error: error.message }, "*");
    }
  });
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'element-selector-loader-ready' }, "*");
    console.log('[ElementSelectorLoader] Ready and waiting for injection request');
  }
})();
</script>
`;

/**
 * Vite 插件：自动注入 ElementSelectorLoader
 * 在所有 HTML 响应的 </body> 前注入脚本
 */
function elementSelectorPlugin() {
  return {
    name: 'element-selector-loader',
    transformIndexHtml(html: string) {
      // 检查是否已经有 ElementSelectorLoader
      if (html.includes('ElementSelectorLoader')) {
        return html;
      }
      // 在 </body> 前注入脚本
      return html.replace('</body>', elementSelectorLoaderScript + '</body>');
    }
  };
}

/**
 * Vite 插件：包裹内联模块脚本
 * 解决 AI 生成代码中变量重复声明的问题
 *
 * 问题：当 HTML 中有多个 <script type="module"> 块时，Dev 模式正常，
 * 但 Build 时 Rollup 会合并脚本，导致同名变量冲突报错。
 *
 * 方案：用 IIFE 包裹内联脚本内容，隔离各自作用域。
 */
function wrapInlineModuleScripts() {
  return {
    name: 'wrap-inline-module-scripts',
    apply: 'build' as any, // 仅在构建时生效
    transformIndexHtml: {
      order: 'pre' as any, // 在其他插件之前执行
      handler(html: string) {
        // 匹配内联的 <script type="module">（不包含 src 属性的）
        return html.replace(
          /<script\s+type=["']module["'](?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/gi,
          (match, attrs, content) => {
            // 跳过空脚本
            if (!content.trim()) {
              return match;
            }
            // 检查是否有顶级 import/export 语句（这些不能放在 IIFE 中）
            if (/^\s*(import|export)\s/m.test(content)) {
              return match;
            }
            // 用 IIFE 包裹内容以隔离作用域
            const wrappedContent = `(function() {\n"use strict";\n${content}\n})();`;
            return `<script type="module"${attrs}>${wrappedContent}</script>`;
          }
        );
      }
    }
  };
}

// 统一输出到 dist 目录
// publish 流程会在构建后清理 dist，不会影响开发预览
const getOutDir = () => {
  return 'dist';
};

// https://vite.dev/config/
export default defineConfig({
  base: getBasePath(), // 动态设置 base 路径
  plugins: [
    react(),
    tailwindcss(),
    elementSelectorPlugin(),
    wrapInlineModuleScripts()
  ],
  build: {
    outDir: getOutDir(), // 动态设置输出目录
    emptyOutDir: true,
    // 根据构建类型决定是否压缩混淆
    // - 预览构建（preview）：不压缩、不混淆，方便调试
    // - 生产发布（production）：压缩混淆，优化体积
    minify: BUILD_TYPE === 'production' ? 'esbuild' : false,
    // 预览构建生成 sourcemap，方便排查问题
    sourcemap: BUILD_TYPE === 'preview' ? 'inline' : false,
    rollupOptions: {
      output: {
        manualChunks: undefined,  // 减少 chunk 分割以加速构建
        // 预览构建：保留可读的文件名和变量名
        ...(BUILD_TYPE === 'preview' ? {
          entryFileNames: 'assets/[name].js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: 'assets/[name].[ext]',
          // 保留原始变量名，不混淆
          compact: false,
          generatedCode: {
            symbols: false  // 不使用符号简化
          }
        } : {})
      }
    }
  }
})
