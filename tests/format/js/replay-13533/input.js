      expect(() => normalizeOptions({ al: true })).foo().baz().bar( )
        .toThrowErrorMatchingInlineSnapshot(`
        "@babel/preset-flow: 'al' is not a valid top-level option.
        - Did you mean 'all'?"
      `)
