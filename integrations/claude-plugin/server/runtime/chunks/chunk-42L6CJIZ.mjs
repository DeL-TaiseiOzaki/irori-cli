import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  toKebab
} from "./chunk-BQBKTT7P.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Completions.js
var Completions_exports = {};
__export(Completions_exports, {
  complete: () => complete,
  format: () => format,
  register: () => register
});
function register(shell, name) {
  switch (shell) {
    case "bash":
      return bashRegister(name);
    case "zsh":
      return zshRegister(name);
    case "fish":
      return fishRegister(name);
    case "nushell":
      return nushellRegister(name);
  }
}
function complete(commands, rootCommand, argv, index, globals) {
  const current = argv[index] ?? "";
  let scope = {
    commands,
    leaf: rootCommand
  };
  for (let i = 0; i < index; i++) {
    const token = argv[i];
    if (token.startsWith("-"))
      continue;
    let entry = scope.commands.get(token);
    if (!entry)
      continue;
    if (entry._alias && entry.target)
      entry = scope.commands.get(entry.target);
    if (!entry)
      continue;
    if (entry._group && entry.commands) {
      scope = { commands: entry.commands, leaf: entry.root };
    } else {
      scope = { commands: /* @__PURE__ */ new Map(), leaf: entry };
      break;
    }
  }
  const candidates = [];
  if (current.startsWith("-")) {
    const leaf = scope.leaf;
    if (leaf?.options) {
      const shape = leaf.options.shape;
      for (const key of Object.keys(shape)) {
        const kebab = toKebab(key);
        const flag = `--${kebab}`;
        if (flag.startsWith(current))
          candidates.push({ value: flag, description: descriptionOf(shape[key]) });
      }
      if (leaf.alias)
        for (const [name, short] of Object.entries(leaf.alias)) {
          const flag = `-${short}`;
          if (flag.startsWith(current)) {
            const desc = descriptionOf(shape[name]);
            candidates.push({ value: flag, description: desc });
          }
        }
    }
    if (globals) {
      const globalShape = globals.schema.shape;
      for (const key of Object.keys(globalShape)) {
        const kebab = toKebab(key);
        const flag = `--${kebab}`;
        if (flag.startsWith(current) && !candidates.some((c) => c.value === flag))
          candidates.push({ value: flag, description: descriptionOf(globalShape[key]) });
      }
      if (globals.alias)
        for (const [name, short] of Object.entries(globals.alias)) {
          const flag = `-${short}`;
          if (flag.startsWith(current) && !candidates.some((c) => c.value === flag)) {
            const desc = descriptionOf(globalShape[name]);
            candidates.push({ value: flag, description: desc });
          }
        }
    }
    return candidates;
  }
  if (index > 0) {
    const prev = argv[index - 1];
    const leaf = scope.leaf;
    if (prev.startsWith("-")) {
      if (leaf?.options) {
        const name = resolveOptionName(prev, leaf);
        if (name) {
          const values = possibleValues(name, leaf.options);
          if (values) {
            for (const v of values)
              if (v.startsWith(current))
                candidates.push({ value: v });
            return candidates;
          }
          if (!isBooleanOption(name, leaf.options))
            return candidates;
        }
      }
      if (globals) {
        const globalEntry = { options: globals.schema, alias: globals.alias };
        const name = resolveOptionName(prev, globalEntry);
        if (name) {
          const values = possibleValues(name, globals.schema);
          if (values) {
            for (const v of values)
              if (v.startsWith(current))
                candidates.push({ value: v });
            return candidates;
          }
          if (!isBooleanOption(name, globals.schema))
            return candidates;
        }
      }
    }
  }
  for (const [name, entry] of scope.commands) {
    if (entry._alias)
      continue;
    if (name.startsWith(current))
      candidates.push({
        value: name,
        description: entry.description,
        ...entry._group ? { noSpace: true } : void 0
      });
  }
  return candidates;
}
function format(shell, candidates) {
  switch (shell) {
    case "bash": {
      return candidates.map((c) => c.noSpace ? `${c.value}` : c.value).join("\v");
    }
    case "zsh": {
      return candidates.map((c) => {
        const escaped = c.value.replaceAll(":", "\\:");
        return c.description ? `${escaped}:${c.description}` : escaped;
      }).join("\n");
    }
    case "fish": {
      return candidates.map((c) => c.description ? `${c.value}	${c.description}` : c.value).join("\n");
    }
    case "nushell": {
      const records = candidates.map((c) => {
        const record = { value: c.value };
        if (c.description)
          record.description = c.description;
        return record;
      });
      return JSON.stringify(records);
    }
  }
}
function resolveOptionName(token, entry) {
  if (!entry.options)
    return void 0;
  const known = new Set(Object.keys(entry.options.shape));
  const kebabToCamel = /* @__PURE__ */ new Map();
  for (const name of known) {
    const kebab = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    if (kebab !== name)
      kebabToCamel.set(kebab, name);
  }
  if (token.startsWith("--")) {
    const raw = token.slice(2);
    const name = kebabToCamel.get(raw) ?? raw;
    return known.has(name) ? name : void 0;
  }
  if (token.startsWith("-") && token.length === 2 && entry.alias) {
    const short = token.slice(1);
    for (const [name, alias] of Object.entries(entry.alias))
      if (alias === short)
        return name;
  }
  return void 0;
}
function isBooleanOption(name, schema) {
  const field = schema.shape[name];
  if (!field)
    return false;
  if (typeof field.meta === "function" && field.meta()?.count === true)
    return true;
  return unwrap(field).constructor.name === "ZodBoolean";
}
function possibleValues(name, schema) {
  const field = schema.shape[name];
  if (!field)
    return void 0;
  const inner = unwrap(field);
  if (inner.constructor.name === "ZodEnum")
    return Object.values(inner._zod.def.entries);
  if (inner.constructor.name === "ZodNativeEnum")
    return Object.keys(inner._zod.def.values);
  return void 0;
}
function unwrap(schema) {
  let s = schema;
  while (s._zod?.def?.innerType)
    s = s._zod.def.innerType;
  return s;
}
function descriptionOf(schema) {
  if (!schema)
    return void 0;
  return schema.description;
}
function ident(name) {
  return name.replace(/[^a-zA-Z0-9_]/g, "_");
}
function bashRegister(name) {
  const id = ident(name);
  return `_incur_complete_${id}() {
    local IFS=$'\\013'
    local _COMPLETE_INDEX=\${COMP_CWORD}
    local _completions
    _completions=( $(
        export COMPLETE="bash"
        export _COMPLETE_INDEX="$_COMPLETE_INDEX"
        "${name}" -- "\${COMP_WORDS[@]}"
    ) )
    if [[ $? != 0 ]]; then
        unset COMPREPLY
        return
    fi
    local _nospace=false
    COMPREPLY=()
    for _c in "\${_completions[@]}"; do
        if [[ "$_c" == *$'\\001' ]]; then
            _nospace=true
            _c=\${_c%$'\\001'}
        fi
        COMPREPLY+=("$_c")
    done
    if [[ $_nospace == true ]]; then
        compopt -o nospace 2>/dev/null
    fi
}
complete -o default -o bashdefault -o nosort -F _incur_complete_${id} ${name} 2>/dev/null ||
    complete -o default -o bashdefault -F _incur_complete_${id} ${name}`;
}
function zshRegister(name) {
  const id = ident(name);
  return `#compdef ${name}
_incur_complete_${id}() {
    local completions=("\${(@f)$(
        export _COMPLETE_INDEX=$(( CURRENT - 1 ))
        export COMPLETE="zsh"
        "${name}" -- "\${words[@]}" 2>/dev/null
    )}")
    if [[ -n $completions ]]; then
        _describe 'values' completions -S ''
    fi
}
compdef _incur_complete_${id} ${name}`;
}
function fishRegister(name) {
  return `complete --keep-order --exclusive --command ${name} \\
    --arguments "(COMPLETE=fish ${name} -- (commandline --current-process --tokenize --cut-at-cursor) (commandline --current-token))"`;
}
function nushellRegister(name) {
  const id = ident(name);
  return `# External completer for ${name}
# Add to $env.config.completions.external.completer or use in a dispatch completer.
let _incur_complete_${id} = {|spans|
    COMPLETE=nushell ${name} -- ...$spans | from json
}`;
}

export {
  register,
  complete,
  format,
  Completions_exports
};
