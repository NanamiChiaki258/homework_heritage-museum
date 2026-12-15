Component({
  properties: {
    // loading | empty | error | ready（ready 时不渲染任何内容）
    state: { type: String, value: 'loading' },
    text: { type: String, value: '加载中' },
    hint: { type: String, value: '' }
  },

  methods: {
    onRetry() {
      this.triggerEvent('retry');
    }
  }
});
