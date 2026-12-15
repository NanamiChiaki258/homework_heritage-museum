/**
 * 项目卡片
 * ------------------------------------------------------------
 * 一个组件覆盖三种用法：
 *   grid —— 首页「浏览最多」横向列表、项目库双列
 *   row  —— 收藏列表（左侧封面 + 右侧信息 + 取消按钮）
 * actionText 非空时右侧出现文字按钮，点击只抛事件，不在这里改数据，
 * 由页面决定「取消收藏」要不要二次确认。
 */

Component({
  properties: {
    item: { type: Object, value: {} },
    layout: { type: String, value: 'grid' },
    actionText: { type: String, value: '' }
  },

  data: {
    src: ''
  },

  observers: {
    item(val) {
      const next = (val && val.cover) || '';
      if (next !== this.data.src) this.setData({ src: next });
    }
  },

  methods: {
    /**
     * 打开详情。事件名用 open 而不是 tap：
     * tap 是原生事件名，页面写 bind:tap 会拿到不含 id 的原生事件，
     * 必须用一个自定义名把 item.id 明确带出去。
     */
    onTap() {
      this.triggerEvent('open', { id: this.data.item.id });
    },

    onAction() {
      this.triggerEvent('action', { id: this.data.item.id });
    },

    /**
     * 在线模式取服务器原图；服务器不可达时（图裂）自动换成随包封面，
     * 避免整屏骨架色块。fallback 为空说明本来用的就是随包图，不再重试。
     */
    onImgError() {
      const fb = (this.data.item && this.data.item.coverFallback) || '';
      if (fb && fb !== this.data.src) {
        this.setData({ src: fb });
      }
    }
  }
});
