(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp, SystemBarsStyle, SystemBarType, SystemBarsPluginWeb, SystemBars;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins = cap.Plugins = cap.Plugins || {};
        const getPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const isNativePlatform = () => getPlatform() !== "web";
        const isPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const getPluginHeader = (pluginName) => {
          var _a;
          return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
        };
        const handleError = (err) => win.console.error(err);
        const registeredPlugins = /* @__PURE__ */ new Map();
        const registerPlugin2 = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a, _b;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
              }
            } else if (impl) {
              return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback);
            const remove = async () => {
              const callbackId = await call;
              removeListener({
                eventName,
                callbackId
              }, callback);
            };
            const p = new Promise((resolve2) => call.then(() => resolve2({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
          });
          return proxy;
        };
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
        constructor() {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          var _a;
          return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          this.listeners[eventName].splice(index, 1);
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve2, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve2(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
      (function(SystemBarsStyle2) {
        SystemBarsStyle2["Dark"] = "DARK";
        SystemBarsStyle2["Light"] = "LIGHT";
        SystemBarsStyle2["Default"] = "DEFAULT";
      })(SystemBarsStyle || (SystemBarsStyle = {}));
      (function(SystemBarType2) {
        SystemBarType2["StatusBar"] = "StatusBar";
        SystemBarType2["NavigationBar"] = "NavigationBar";
      })(SystemBarType || (SystemBarType = {}));
      SystemBarsPluginWeb = class extends WebPlugin {
        async setStyle() {
          this.unavailable("not available for web");
        }
        async setAnimation() {
          this.unavailable("not available for web");
        }
        async show() {
          this.unavailable("not available for web");
        }
        async hide() {
          this.unavailable("not available for web");
        }
      };
      SystemBars = registerPlugin("SystemBars", {
        web: () => new SystemBarsPluginWeb()
      });
    }
  });

  // node_modules/@capacitor/filesystem/dist/esm/definitions.js
  var Directory, Encoding;
  var init_definitions = __esm({
    "node_modules/@capacitor/filesystem/dist/esm/definitions.js"() {
      (function(Directory2) {
        Directory2["Documents"] = "DOCUMENTS";
        Directory2["Data"] = "DATA";
        Directory2["Library"] = "LIBRARY";
        Directory2["Cache"] = "CACHE";
        Directory2["External"] = "EXTERNAL";
        Directory2["ExternalStorage"] = "EXTERNAL_STORAGE";
        Directory2["ExternalCache"] = "EXTERNAL_CACHE";
        Directory2["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
        Directory2["Temporary"] = "TEMPORARY";
      })(Directory || (Directory = {}));
      (function(Encoding2) {
        Encoding2["UTF8"] = "utf8";
        Encoding2["ASCII"] = "ascii";
        Encoding2["UTF16"] = "utf16";
      })(Encoding || (Encoding = {}));
    }
  });

  // node_modules/@capacitor/filesystem/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    FilesystemWeb: () => FilesystemWeb
  });
  function resolve(path) {
    const posix = path.split("/").filter((item) => item !== ".");
    const newPosix = [];
    posix.forEach((item) => {
      if (item === ".." && newPosix.length > 0 && newPosix[newPosix.length - 1] !== "..") {
        newPosix.pop();
      } else {
        newPosix.push(item);
      }
    });
    return newPosix.join("/");
  }
  function isPathParent(parent, children) {
    parent = resolve(parent);
    children = resolve(children);
    const pathsA = parent.split("/");
    const pathsB = children.split("/");
    return parent !== children && pathsA.every((value, index) => value === pathsB[index]);
  }
  var FilesystemWeb;
  var init_web = __esm({
    "node_modules/@capacitor/filesystem/dist/esm/web.js"() {
      init_dist();
      init_definitions();
      FilesystemWeb = class _FilesystemWeb extends WebPlugin {
        constructor() {
          super(...arguments);
          this.DB_VERSION = 1;
          this.DB_NAME = "Disc";
          this._writeCmds = ["add", "put", "delete"];
          this.downloadFile = async (options) => {
            var _a, _b;
            const requestInit = buildRequestInit(options, options.webFetchExtra);
            const response = await fetch(options.url, requestInit);
            let blob;
            if (!options.progress)
              blob = await response.blob();
            else if (!(response === null || response === void 0 ? void 0 : response.body))
              blob = new Blob();
            else {
              const reader = response.body.getReader();
              let bytes = 0;
              const chunks = [];
              const contentType = response.headers.get("content-type");
              const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
              while (true) {
                const { done, value } = await reader.read();
                if (done)
                  break;
                chunks.push(value);
                bytes += (value === null || value === void 0 ? void 0 : value.length) || 0;
                const status = {
                  url: options.url,
                  bytes,
                  contentLength
                };
                this.notifyListeners("progress", status);
              }
              const allChunks = new Uint8Array(bytes);
              let position = 0;
              for (const chunk of chunks) {
                if (typeof chunk === "undefined")
                  continue;
                allChunks.set(chunk, position);
                position += chunk.length;
              }
              blob = new Blob([allChunks.buffer], { type: contentType || void 0 });
            }
            const result = await this.writeFile({
              path: options.path,
              directory: (_a = options.directory) !== null && _a !== void 0 ? _a : void 0,
              recursive: (_b = options.recursive) !== null && _b !== void 0 ? _b : false,
              data: blob
            });
            return { path: result.uri, blob };
          };
        }
        readFileInChunks(_options, _callback) {
          throw this.unavailable("Method not implemented.");
        }
        async initDb() {
          if (this._db !== void 0) {
            return this._db;
          }
          if (!("indexedDB" in window)) {
            throw this.unavailable("This browser doesn't support IndexedDB");
          }
          return new Promise((resolve2, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
            request.onupgradeneeded = _FilesystemWeb.doUpgrade;
            request.onsuccess = () => {
              this._db = request.result;
              resolve2(request.result);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => {
              console.warn("db blocked");
            };
          });
        }
        static doUpgrade(event) {
          const eventTarget = event.target;
          const db = eventTarget.result;
          switch (event.oldVersion) {
            case 0:
            case 1:
            default: {
              if (db.objectStoreNames.contains("FileStorage")) {
                db.deleteObjectStore("FileStorage");
              }
              const store = db.createObjectStore("FileStorage", { keyPath: "path" });
              store.createIndex("by_folder", "folder");
            }
          }
        }
        async dbRequest(cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const req = store[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        async dbIndexRequest(indexName, cmd, args) {
          const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
          return this.initDb().then((conn) => {
            return new Promise((resolve2, reject) => {
              const tx = conn.transaction(["FileStorage"], readFlag);
              const store = tx.objectStore("FileStorage");
              const index = store.index(indexName);
              const req = index[cmd](...args);
              req.onsuccess = () => resolve2(req.result);
              req.onerror = () => reject(req.error);
            });
          });
        }
        getPath(directory, uriPath) {
          const cleanedUriPath = uriPath !== void 0 ? uriPath.replace(/^[/]+|[/]+$/g, "") : "";
          let fsPath = "";
          if (directory !== void 0)
            fsPath += "/" + directory;
          if (uriPath !== "")
            fsPath += "/" + cleanedUriPath;
          return fsPath;
        }
        async clear() {
          const conn = await this.initDb();
          const tx = conn.transaction(["FileStorage"], "readwrite");
          const store = tx.objectStore("FileStorage");
          store.clear();
        }
        /**
         * Read a file from disk
         * @param options options for the file read
         * @return a promise that resolves with the read file data result
         */
        async readFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          return { data: entry.content ? entry.content : "" };
        }
        /**
         * Write a file to disk in the specified location on device
         * @param options options for the file write
         * @return a promise that resolves with the file write result
         */
        async writeFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const doRecursive = options.recursive;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: doRecursive
              });
            }
          }
          if (!encoding && !(data instanceof Blob)) {
            data = data.indexOf(",") >= 0 ? data.split(",")[1] : data;
            if (!this.isBase64String(data))
              throw Error("The supplied data is not valid base64 content.");
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data instanceof Blob ? data.size : data.length,
            ctime: now,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
          return {
            uri: pathObj.path
          };
        }
        /**
         * Append to a file on disk in the specified location on device
         * @param options options for the file append
         * @return a promise that resolves with the file write result
         */
        async appendFile(options) {
          const path = this.getPath(options.directory, options.path);
          let data = options.data;
          const encoding = options.encoding;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const now = Date.now();
          let ctime = now;
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (occupiedEntry && occupiedEntry.type === "directory")
            throw Error("The supplied path is a directory.");
          const parentEntry = await this.dbRequest("get", [parentPath]);
          if (parentEntry === void 0) {
            const subDirIndex = parentPath.indexOf("/", 1);
            if (subDirIndex !== -1) {
              const parentArgPath = parentPath.substr(subDirIndex);
              await this.mkdir({
                path: parentArgPath,
                directory: options.directory,
                recursive: true
              });
            }
          }
          if (!encoding && !this.isBase64String(data))
            throw Error("The supplied data is not valid base64 content.");
          if (occupiedEntry !== void 0) {
            if (occupiedEntry.content instanceof Blob) {
              throw Error("The occupied entry contains a Blob object which cannot be appended to.");
            }
            if (occupiedEntry.content !== void 0 && !encoding) {
              data = btoa(atob(occupiedEntry.content) + atob(data));
            } else {
              data = occupiedEntry.content + data;
            }
            ctime = occupiedEntry.ctime;
          }
          const pathObj = {
            path,
            folder: parentPath,
            type: "file",
            size: data.length,
            ctime,
            mtime: now,
            content: data
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Delete a file from disk
         * @param options options for the file delete
         * @return a promise that resolves with the deleted file data result
         */
        async deleteFile(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (entry === void 0)
            throw Error("File does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          if (entries.length !== 0)
            throw Error("Folder is not empty.");
          await this.dbRequest("delete", [path]);
        }
        /**
         * Create a directory.
         * @param options options for the mkdir
         * @return a promise that resolves with the mkdir result
         */
        async mkdir(options) {
          const path = this.getPath(options.directory, options.path);
          const doRecursive = options.recursive;
          const parentPath = path.substr(0, path.lastIndexOf("/"));
          const depth = (path.match(/\//g) || []).length;
          const parentEntry = await this.dbRequest("get", [parentPath]);
          const occupiedEntry = await this.dbRequest("get", [path]);
          if (depth === 1)
            throw Error("Cannot create Root directory");
          if (occupiedEntry !== void 0)
            throw Error("Current directory does already exist.");
          if (!doRecursive && depth !== 2 && parentEntry === void 0)
            throw Error("Parent directory must exist");
          if (doRecursive && depth !== 2 && parentEntry === void 0) {
            const parentArgPath = parentPath.substr(parentPath.indexOf("/", 1));
            await this.mkdir({
              path: parentArgPath,
              directory: options.directory,
              recursive: doRecursive
            });
          }
          const now = Date.now();
          const pathObj = {
            path,
            folder: parentPath,
            type: "directory",
            size: 0,
            ctime: now,
            mtime: now
          };
          await this.dbRequest("put", [pathObj]);
        }
        /**
         * Remove a directory
         * @param options the options for the directory remove
         */
        async rmdir(options) {
          const { path, directory, recursive } = options;
          const fullPath = this.getPath(directory, path);
          const entry = await this.dbRequest("get", [fullPath]);
          if (entry === void 0)
            throw Error("Folder does not exist.");
          if (entry.type !== "directory")
            throw Error("Requested path is not a directory");
          const readDirResult = await this.readdir({ path, directory });
          if (readDirResult.files.length !== 0 && !recursive)
            throw Error("Folder is not empty");
          for (const entry2 of readDirResult.files) {
            const entryPath = `${path}/${entry2.name}`;
            const entryObj = await this.stat({ path: entryPath, directory });
            if (entryObj.type === "file") {
              await this.deleteFile({ path: entryPath, directory });
            } else {
              await this.rmdir({ path: entryPath, directory, recursive });
            }
          }
          await this.dbRequest("delete", [fullPath]);
        }
        /**
         * Return a list of files from the directory (not recursive)
         * @param options the options for the readdir operation
         * @return a promise that resolves with the readdir directory listing result
         */
        async readdir(options) {
          const path = this.getPath(options.directory, options.path);
          const entry = await this.dbRequest("get", [path]);
          if (options.path !== "" && entry === void 0)
            throw Error("Folder does not exist.");
          const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
          const files = await Promise.all(entries.map(async (e) => {
            let subEntry = await this.dbRequest("get", [e]);
            if (subEntry === void 0) {
              subEntry = await this.dbRequest("get", [e + "/"]);
            }
            return {
              name: e.substring(path.length + 1),
              type: subEntry.type,
              size: subEntry.size,
              ctime: subEntry.ctime,
              mtime: subEntry.mtime,
              uri: subEntry.path
            };
          }));
          return { files };
        }
        /**
         * Return full File URI for a path and directory
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async getUri(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          return {
            uri: (entry === null || entry === void 0 ? void 0 : entry.path) || path
          };
        }
        /**
         * Return data about a file
         * @param options the options for the stat operation
         * @return a promise that resolves with the file stat result
         */
        async stat(options) {
          const path = this.getPath(options.directory, options.path);
          let entry = await this.dbRequest("get", [path]);
          if (entry === void 0) {
            entry = await this.dbRequest("get", [path + "/"]);
          }
          if (entry === void 0)
            throw Error("Entry does not exist.");
          return {
            name: entry.path.substring(path.length + 1),
            type: entry.type,
            size: entry.size,
            ctime: entry.ctime,
            mtime: entry.mtime,
            uri: entry.path
          };
        }
        /**
         * Rename a file or directory
         * @param options the options for the rename operation
         * @return a promise that resolves with the rename result
         */
        async rename(options) {
          await this._copy(options, true);
          return;
        }
        /**
         * Copy a file or directory
         * @param options the options for the copy operation
         * @return a promise that resolves with the copy result
         */
        async copy(options) {
          return this._copy(options, false);
        }
        async requestPermissions() {
          return { publicStorage: "granted" };
        }
        async checkPermissions() {
          return { publicStorage: "granted" };
        }
        /**
         * Function that can perform a copy or a rename
         * @param options the options for the rename operation
         * @param doRename whether to perform a rename or copy operation
         * @return a promise that resolves with the result
         */
        async _copy(options, doRename = false) {
          let { toDirectory } = options;
          const { to, from, directory: fromDirectory } = options;
          if (!to || !from) {
            throw Error("Both to and from must be provided");
          }
          if (!toDirectory) {
            toDirectory = fromDirectory;
          }
          const fromPath = this.getPath(fromDirectory, from);
          const toPath = this.getPath(toDirectory, to);
          if (fromPath === toPath) {
            return {
              uri: toPath
            };
          }
          if (isPathParent(fromPath, toPath)) {
            throw Error("To path cannot contain the from path");
          }
          let toObj;
          try {
            toObj = await this.stat({
              path: to,
              directory: toDirectory
            });
          } catch (e) {
            const toPathComponents = to.split("/");
            toPathComponents.pop();
            const toPath2 = toPathComponents.join("/");
            if (toPathComponents.length > 0) {
              const toParentDirectory = await this.stat({
                path: toPath2,
                directory: toDirectory
              });
              if (toParentDirectory.type !== "directory") {
                throw new Error("Parent directory of the to path is a file");
              }
            }
          }
          if (toObj && toObj.type === "directory") {
            throw new Error("Cannot overwrite a directory with a file");
          }
          const fromObj = await this.stat({
            path: from,
            directory: fromDirectory
          });
          const updateTime = async (path, ctime2, mtime) => {
            const fullPath = this.getPath(toDirectory, path);
            const entry = await this.dbRequest("get", [fullPath]);
            entry.ctime = ctime2;
            entry.mtime = mtime;
            await this.dbRequest("put", [entry]);
          };
          const ctime = fromObj.ctime ? fromObj.ctime : Date.now();
          switch (fromObj.type) {
            // The "from" object is a file
            case "file": {
              const file = await this.readFile({
                path: from,
                directory: fromDirectory
              });
              if (doRename) {
                await this.deleteFile({
                  path: from,
                  directory: fromDirectory
                });
              }
              let encoding;
              if (!(file.data instanceof Blob) && !this.isBase64String(file.data)) {
                encoding = Encoding.UTF8;
              }
              const writeResult = await this.writeFile({
                path: to,
                directory: toDirectory,
                data: file.data,
                encoding
              });
              if (doRename) {
                await updateTime(to, ctime, fromObj.mtime);
              }
              return writeResult;
            }
            case "directory": {
              if (toObj) {
                throw Error("Cannot move a directory over an existing object");
              }
              try {
                await this.mkdir({
                  path: to,
                  directory: toDirectory,
                  recursive: false
                });
                if (doRename) {
                  await updateTime(to, ctime, fromObj.mtime);
                }
              } catch (e) {
              }
              const contents = (await this.readdir({
                path: from,
                directory: fromDirectory
              })).files;
              for (const filename of contents) {
                await this._copy({
                  from: `${from}/${filename.name}`,
                  to: `${to}/${filename.name}`,
                  directory: fromDirectory,
                  toDirectory
                }, doRename);
              }
              if (doRename) {
                await this.rmdir({
                  path: from,
                  directory: fromDirectory
                });
              }
            }
          }
          return {
            uri: toPath
          };
        }
        isBase64String(str) {
          try {
            return btoa(atob(str)) == str;
          } catch (err) {
            return false;
          }
        }
      };
      FilesystemWeb._debug = true;
    }
  });

  // node_modules/@capacitor/share/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    ShareWeb: () => ShareWeb
  });
  var ShareWeb;
  var init_web2 = __esm({
    "node_modules/@capacitor/share/dist/esm/web.js"() {
      init_dist();
      ShareWeb = class extends WebPlugin {
        async canShare() {
          if (typeof navigator === "undefined" || !navigator.share) {
            return { value: false };
          } else {
            return { value: true };
          }
        }
        async share(options) {
          if (typeof navigator === "undefined" || !navigator.share) {
            throw this.unavailable("Share API not available in this browser");
          }
          await navigator.share({
            title: options.title,
            text: options.text,
            url: options.url
          });
          return {};
        }
      };
    }
  });

  // src/app.js
  init_dist();

  // node_modules/@capacitor/filesystem/dist/esm/index.js
  init_dist();

  // node_modules/@capacitor/synapse/dist/synapse.mjs
  function s(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return new Proxy({}, {
            get(w, o) {
              return (c, p, r) => {
                const i = t.Capacitor.Plugins[n];
                if (i === void 0) {
                  r(new Error(`Capacitor plugin ${n} not found`));
                  return;
                }
                if (typeof i[o] != "function") {
                  r(new Error(`Method ${o} not found in Capacitor plugin ${n}`));
                  return;
                }
                (async () => {
                  try {
                    const a = await i[o](c);
                    p(a);
                  } catch (a) {
                    r(a);
                  }
                })();
              };
            }
          });
        }
      }
    );
  }
  function u(t) {
    t.CapacitorUtils.Synapse = new Proxy(
      {},
      {
        get(e, n) {
          return t.cordova.plugins[n];
        }
      }
    );
  }
  function f(t = false) {
    typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
  }

  // node_modules/@capacitor/filesystem/dist/esm/index.js
  init_definitions();
  var Filesystem = registerPlugin("Filesystem", {
    web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.FilesystemWeb())
  });
  f();

  // node_modules/@capacitor/share/dist/esm/index.js
  init_dist();
  var Share = registerPlugin("Share", {
    web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.ShareWeb())
  });

  // src/app.js
  var currentStudent = null;
  var quizScore = 0;
  var PASS_MARKS = 6;
  var TOTAL_QUESTIONS = 10;
  var quizPool = [
    // --- सर्वसाधारण AI ---
    { q: "AI \u092E\u094D\u0939\u0923\u091C\u0947 \u0915\u093E\u092F?", options: ["Artificial Intelligence", "Automatic Internet", "Advanced Instruction", "Android Interface"], answer: 0 },
    { q: "AI Tool \u0935\u093E\u092A\u0930\u0924\u093E\u0928\u093E 'Prompt' \u092E\u094D\u0939\u0923\u091C\u0947 \u0915\u093E\u092F?", options: ["\u0938\u0949\u092B\u094D\u091F\u0935\u0947\u0905\u0930\u091A\u0947 \u0928\u093E\u0935", "AI \u0932\u093E \u0926\u093F\u0932\u0947\u0932\u0940 \u0938\u0942\u091A\u0928\u093E/\u092A\u094D\u0930\u0936\u094D\u0928", "\u0907\u0902\u091F\u0930\u0928\u0947\u091F \u0938\u094D\u092A\u0940\u0921", "\u0915\u0949\u092E\u094D\u092A\u094D\u092F\u0941\u091F\u0930\u091A\u093E \u092D\u093E\u0917"], answer: 1 },
    { q: "AI \u091F\u0942\u0932\u094D\u0938 \u0935\u093E\u092A\u0930\u0923\u094D\u092F\u093E\u091A\u093E \u092E\u0941\u0916\u094D\u092F \u092B\u093E\u092F\u0926\u093E \u0915\u093E\u092F?", options: ["\u0935\u0947\u0933 \u0935\u093E\u092F\u093E \u091C\u093E\u0924\u094B", "\u0915\u093E\u092E \u091C\u0932\u0926 \u0935 \u0938\u094B\u092A\u0947 \u0939\u094B\u0924\u0947", "\u0907\u0902\u091F\u0930\u0928\u0947\u091F \u092C\u0902\u0926 \u0939\u094B\u0924\u0947", "\u0915\u093E\u0939\u0940\u091A \u092B\u093E\u092F\u0926\u093E \u0928\u093E\u0939\u0940"], answer: 1 },
    { q: "AI Tools \u0935\u093E\u092A\u0930\u0924\u093E\u0928\u093E \u0915\u094B\u0923\u0924\u0940 \u0915\u093E\u0933\u091C\u0940 \u0918\u094D\u092F\u093E\u0935\u0940?", options: ["\u091A\u0941\u0915\u0940\u091A\u0940 \u092E\u093E\u0939\u093F\u0924\u0940 \u0928 \u0924\u092A\u093E\u0938\u0924\u093E \u0935\u093E\u092A\u0930\u0923\u0947", "\u0906\u0909\u091F\u092A\u0941\u091F \u0924\u092A\u093E\u0938\u0942\u0928 \u0935 \u0938\u092E\u091C\u0942\u0928 \u0935\u093E\u092A\u0930\u0923\u0947", "\u092A\u0942\u0930\u094D\u0923\u092A\u0923\u0947 \u0915\u0949\u092A\u0940-\u092A\u0947\u0938\u094D\u091F \u0915\u0930\u0923\u0947", "\u0915\u093E\u0939\u0940\u0939\u0940 \u0915\u093E\u0933\u091C\u0940 \u0928\u0915\u094B"], answer: 1 },
    { q: "\u0935\u093F\u0926\u094D\u092F\u093E\u0930\u094D\u0925\u094D\u092F\u093E\u0902\u0938\u093E\u0920\u0940 AI Tools \u091A\u093E \u0909\u092A\u092F\u094B\u0917 \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0939\u094B\u090A \u0936\u0915\u0924\u094B?", options: ["\u0905\u092D\u094D\u092F\u093E\u0938\u093E\u0924 \u092E\u0926\u0924 \u0935 \u0928\u0935\u0940\u0928 \u0915\u0932\u094D\u092A\u0928\u093E \u092E\u093F\u0933\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092B\u0915\u094D\u0924 \u0917\u0947\u092E \u0916\u0947\u0933\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0935\u0947\u0933 \u0935\u093E\u092F\u093E \u0918\u093E\u0932\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0915\u093E\u0939\u0940\u091A \u0909\u092A\u092F\u094B\u0917 \u0928\u093E\u0939\u0940"], answer: 0 },
    { q: "AI Tool \u091A\u093E \u0935\u093E\u092A\u0930 \u091C\u092C\u093E\u092C\u0926\u093E\u0930\u0940\u0928\u0947 \u0915\u0930\u0923\u0947 \u0915\u093E \u092E\u0939\u0924\u094D\u0924\u094D\u0935\u093E\u091A\u0947 \u0906\u0939\u0947?", options: ["\u0917\u0930\u091C \u0928\u093E\u0939\u0940", "\u091A\u0941\u0915\u0940\u091A\u093E \u0935\u093E\u092A\u0930 \u091F\u093E\u0933\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u0935 \u0928\u0948\u0924\u093F\u0915\u0924\u093E \u0930\u093E\u0916\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092B\u0915\u094D\u0924 \u092E\u091C\u0947\u0938\u093E\u0920\u0940", "\u0915\u093E\u0939\u0940 \u0909\u092A\u092F\u094B\u0917 \u0928\u093E\u0939\u0940"], answer: 1 },
    // --- ChatGPT ---
    { q: "ChatGPT \u0939\u0947 \u0915\u094B\u0923\u0924\u094D\u092F\u093E \u092A\u094D\u0930\u0915\u093E\u0930\u091A\u0947 AI Tool \u0906\u0939\u0947?", options: ["\u0907\u092E\u0947\u091C \u090F\u0921\u093F\u091F\u093F\u0902\u0917 \u091F\u0942\u0932", "\u091F\u0947\u0915\u094D\u0938\u094D\u091F/\u091A\u0945\u091F \u0906\u0927\u093E\u0930\u093F\u0924 AI \u0905\u0938\u093F\u0938\u094D\u091F\u0902\u091F", "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u090F\u0921\u093F\u091F\u093F\u0902\u0917 \u091F\u0942\u0932", "\u0917\u0947\u092E"], answer: 1 },
    { q: "ChatGPT \u0915\u094B\u0923\u0924\u094D\u092F\u093E \u0915\u0902\u092A\u0928\u0940\u0928\u0947 \u092C\u0928\u0935\u0932\u0947 \u0906\u0939\u0947?", options: ["Google", "Microsoft", "OpenAI", "Meta"], answer: 2 },
    { q: "ChatGPT \u091A\u093E \u0909\u092A\u092F\u094B\u0917 \u092A\u094D\u0930\u093E\u092E\u0941\u0916\u094D\u092F\u093E\u0928\u0947 \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0939\u094B\u0924\u094B?", options: ["\u092B\u0915\u094D\u0924 \u092B\u094B\u091F\u094B \u0915\u093E\u0922\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092A\u094D\u0930\u0936\u094D\u0928\u094B\u0924\u094D\u0924\u0930\u0947, \u0932\u0947\u0916\u0928 \u0935 \u0938\u0902\u092D\u093E\u0937\u0923\u093E\u0938\u093E\u0920\u0940", "\u0917\u093E\u0923\u0940 \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u090F\u0921\u093F\u091F\u093F\u0902\u0917\u0938\u093E\u0920\u0940"], answer: 1 },
    // --- Gemini ---
    { q: "Gemini \u0939\u0947 AI Tool \u0915\u094B\u0923\u0924\u094D\u092F\u093E \u0915\u0902\u092A\u0928\u0940\u091A\u0947 \u0906\u0939\u0947?", options: ["Google", "OpenAI", "Amazon", "Adobe"], answer: 0 },
    { q: "Gemini \u091A\u093E \u090F\u0915 \u0935\u093F\u0936\u0947\u0937 \u092B\u093E\u092F\u0926\u093E \u0915\u093E\u092F \u0906\u0939\u0947?", options: ["\u092B\u0915\u094D\u0924 \u0917\u093E\u0923\u0940 \u0924\u092F\u093E\u0930 \u0915\u0930\u0924\u0947", "Google \u091A\u094D\u092F\u093E \u0907\u0924\u0930 \u0938\u0947\u0935\u093E\u0902\u0936\u0940 (Docs/Gmail) \u091C\u094B\u0921\u0932\u0947\u0932\u0947 \u0906\u0939\u0947", "\u092B\u0915\u094D\u0924 \u092B\u094B\u091F\u094B \u090F\u0921\u093F\u091F \u0915\u0930\u0924\u0947", "\u0907\u0902\u091F\u0930\u0928\u0947\u091F\u0936\u093F\u0935\u093E\u092F \u091A\u093E\u0932\u0924\u0947"], answer: 1 },
    // --- Copilot ---
    { q: "GitHub Copilot \u0939\u0947 \u091F\u0942\u0932 \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u092A\u094D\u0930\u0938\u093F\u0926\u094D\u0927 \u0906\u0939\u0947?", options: ["\u0917\u093E\u0923\u0940 \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0915\u094B\u0921\u093F\u0902\u0917\u092E\u0927\u094D\u092F\u0947 \u092E\u0926\u0924 \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092B\u094B\u091F\u094B \u090F\u0921\u093F\u091F \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940"], answer: 1 },
    { q: "Microsoft Copilot \u0915\u094B\u0923\u0924\u094D\u092F\u093E \u0915\u0902\u092A\u0928\u0940\u091A\u0947 AI Tool \u0906\u0939\u0947?", options: ["Google", "Microsoft", "Meta", "OpenAI"], answer: 1 },
    // --- Canva AI ---
    { q: "Canva AI \u091A\u093E \u092E\u0941\u0916\u094D\u092F \u0909\u092A\u092F\u094B\u0917 \u0915\u093E\u092F \u0906\u0939\u0947?", options: ["\u0921\u093F\u091D\u093E\u0908\u0928 \u0935 \u0917\u094D\u0930\u093E\u092B\u093F\u0915\u094D\u0938 \u0938\u0939\u091C \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u0947", "\u0915\u094B\u0921 \u0932\u093F\u0939\u093F\u0923\u0947", "\u0917\u093E\u0923\u0940 \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u0947", "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u0915\u0949\u0932 \u0915\u0930\u0923\u0947"], answer: 0 },
    { q: "Canva AI \u0915\u094B\u0923\u093E\u0938\u093E\u0920\u0940 \u0909\u092A\u092F\u0941\u0915\u094D\u0924 \u0906\u0939\u0947?", options: ["\u092B\u0915\u094D\u0924 \u092A\u094D\u0930\u094B\u092B\u0947\u0936\u0928\u0932 \u0921\u093F\u091D\u093E\u092F\u0928\u0930\u094D\u0938\u0938\u093E\u0920\u0940", "\u0921\u093F\u091D\u093E\u0908\u0928\u091A\u093E \u0905\u0928\u0941\u092D\u0935 \u0928\u0938\u0932\u0947\u0932\u094D\u092F\u093E\u0902\u0938\u093E\u0920\u0940\u0939\u0940 \u0938\u094B\u092A\u0947", "\u092B\u0915\u094D\u0924 \u092B\u094B\u091F\u094B\u0917\u094D\u0930\u093E\u092B\u0930\u094D\u0938\u0938\u093E\u0920\u0940", "\u092B\u0915\u094D\u0924 \u0917\u093E\u092F\u0915\u093E\u0902\u0938\u093E\u0920\u0940"], answer: 1 },
    // --- Gamma ---
    { q: "Gamma \u0939\u0947 AI Tool \u092A\u094D\u0930\u093E\u092E\u0941\u0916\u094D\u092F\u093E\u0928\u0947 \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0935\u093E\u092A\u0930\u0932\u0947 \u091C\u093E\u0924\u0947?", options: ["\u092A\u094D\u0930\u0947\u091D\u0947\u0902\u091F\u0947\u0936\u0928/\u0938\u094D\u0932\u093E\u0908\u0921\u094D\u0938 \u091D\u091F\u092A\u091F \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0917\u093E\u0923\u0940 \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0915\u094B\u0921 \u0932\u093F\u0939\u093F\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092B\u094B\u091F\u094B \u090F\u0921\u093F\u091F \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940"], answer: 0 },
    // --- NotebookLM ---
    { q: "NotebookLM \u091A\u093E \u0909\u092A\u092F\u094B\u0917 \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0939\u094B\u0924\u094B?", options: ["\u0906\u092A\u0932\u094D\u092F\u093E \u0938\u094D\u0935\u0924\u0903\u091A\u094D\u092F\u093E \u0926\u0938\u094D\u0924\u0910\u0935\u091C\u093E\u0902\u092E\u0927\u0942\u0928 (documents) \u092E\u093E\u0939\u093F\u0924\u0940 \u0935 \u0938\u093E\u0930\u093E\u0902\u0936 \u0915\u093E\u0922\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0917\u093E\u0923\u0940 \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092B\u094B\u091F\u094B \u0915\u093E\u0922\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0917\u0947\u092E \u0916\u0947\u0933\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940"], answer: 0 },
    { q: "NotebookLM \u0939\u0947 \u0915\u094B\u0923\u0924\u094D\u092F\u093E \u0915\u0902\u092A\u0928\u0940\u091A\u0947 \u091F\u0942\u0932 \u0906\u0939\u0947?", options: ["Google", "Microsoft", "Adobe", "Amazon"], answer: 0 },
    // --- Perplexity ---
    { q: "Perplexity AI \u0932\u093E \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0913\u0933\u0916\u0932\u0947 \u091C\u093E\u0924\u0947?", options: ["\u0938\u0902\u0917\u0940\u0924 \u0928\u093F\u0930\u094D\u092E\u093F\u0924\u0940\u0938\u093E\u0920\u0940", "\u0938\u094D\u0924\u094D\u0930\u094B\u0924\u093E\u0902\u0938\u0939 (sources/citations) \u0916\u093E\u0924\u094D\u0930\u0940\u0936\u0940\u0930 \u0909\u0924\u094D\u0924\u0930\u0947 \u0935 \u0936\u094B\u0927 \u0926\u0947\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u090F\u0921\u093F\u091F\u093F\u0902\u0917\u0938\u093E\u0920\u0940", "\u092B\u0915\u094D\u0924 \u0917\u0947\u092E\u0938\u093E\u0920\u0940"], answer: 1 },
    // --- Suno ---
    { q: "Suno \u0939\u0947 AI Tool \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0935\u093E\u092A\u0930\u0932\u0947 \u091C\u093E\u0924\u0947?", options: ["AI \u091A\u094D\u092F\u093E \u092E\u0926\u0924\u0940\u0928\u0947 \u0917\u093E\u0923\u0940/\u0938\u0902\u0917\u0940\u0924 \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0915\u094B\u0921 \u0932\u093F\u0939\u093F\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092B\u094B\u091F\u094B \u090F\u0921\u093F\u091F \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u092A\u094D\u0930\u0947\u091D\u0947\u0902\u091F\u0947\u0936\u0928 \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940"], answer: 0 },
    // --- Kling ---
    { q: "Kling AI \u0915\u0936\u093E\u0938\u093E\u0920\u0940 \u0935\u093E\u092A\u0930\u0932\u0947 \u091C\u093E\u0924\u0947?", options: ["\u091F\u0947\u0915\u094D\u0938\u094D\u091F/\u092B\u094B\u091F\u094B\u092A\u093E\u0938\u0942\u0928 AI \u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0917\u093E\u0923\u0940 \u0910\u0915\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0908\u092E\u0947\u0932 \u092A\u093E\u0920\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940", "\u0938\u094D\u092A\u094D\u0930\u0947\u0921\u0936\u0940\u091F \u092C\u0928\u0935\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940"], answer: 0 },
    // --- Midjourney ---
    { q: "\u0916\u093E\u0932\u0940\u0932\u092A\u0948\u0915\u0940 \u0915\u094B\u0923\u0924\u0947 AI \u0907\u092E\u0947\u091C \u091C\u0928\u0930\u0947\u0936\u0928 \u091F\u0942\u0932 \u0906\u0939\u0947?", options: ["Midjourney", "MS Word", "Excel", "Notepad"], answer: 0 },
    { q: "Midjourney \u0935\u093E\u092A\u0930\u0942\u0928 \u0915\u093E\u092F \u0924\u092F\u093E\u0930 \u0915\u0930\u0924\u093E \u092F\u0947\u0924\u0947?", options: ["\u092B\u0915\u094D\u0924 \u0917\u093E\u0923\u0940", "\u091F\u0947\u0915\u094D\u0938\u094D\u091F \u0935\u0930\u094D\u0923\u0928\u093E\u0935\u0930\u0942\u0928 \u0938\u0941\u0902\u0926\u0930 AI \u0907\u092E\u0947\u091C\u0947\u0938", "\u0938\u094D\u092A\u094D\u0930\u0947\u0921\u0936\u0940\u091F", "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u0915\u0949\u0932\u094D\u0938"], answer: 1 },
    // --- मिश्र/तुलनात्मक ---
    { q: "\u092A\u094D\u0930\u0947\u091D\u0947\u0902\u091F\u0947\u0936\u0928/\u0938\u094D\u0932\u093E\u0908\u0921\u094D\u0938 \u091D\u091F\u092A\u091F \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u0915\u094B\u0923\u0924\u0947 \u091F\u0942\u0932 \u092F\u094B\u0917\u094D\u092F \u0906\u0939\u0947?", options: ["Gamma", "Suno", "Kling", "Perplexity"], answer: 0 },
    { q: "\u0906\u092A\u0932\u094D\u092F\u093E \u0938\u094D\u0935\u0924\u0903\u091A\u094D\u092F\u093E \u0928\u094B\u091F\u094D\u0938/PDF \u092E\u0927\u0942\u0928 \u0905\u092D\u094D\u092F\u093E\u0938\u093E\u0938\u093E\u0920\u0940 \u0938\u093E\u0930\u093E\u0902\u0936 \u0939\u0935\u093E \u0905\u0938\u0932\u094D\u092F\u093E\u0938 \u0915\u094B\u0923\u0924\u0947 \u091F\u0942\u0932 \u0935\u093E\u092A\u0930\u093E\u0932?", options: ["Midjourney", "NotebookLM", "Suno", "Kling"], answer: 1 },
    { q: "\u092B\u0915\u094D\u0924 \u091F\u0947\u0915\u094D\u0938\u094D\u091F\u0935\u0930\u0942\u0928 \u0938\u0941\u0902\u0926\u0930 \u091A\u093F\u0924\u094D\u0930/\u0907\u092E\u0947\u091C \u0939\u0935\u0940 \u0905\u0938\u0932\u094D\u092F\u093E\u0938 \u0915\u094B\u0923\u0924\u0947 \u091F\u0942\u0932 \u0909\u092A\u092F\u094B\u0917\u0940 \u0906\u0939\u0947?", options: ["Midjourney", "Copilot", "Perplexity", "Gamma"], answer: 0 },
    { q: "AI \u091A\u094D\u092F\u093E \u092E\u0926\u0924\u0940\u0928\u0947 \u0915\u094B\u0921\u093F\u0902\u0917\u092E\u0927\u094D\u092F\u0947 \u0938\u0942\u091A\u0928\u093E (suggestions) \u0939\u0935\u094D\u092F\u093E \u0905\u0938\u0932\u094D\u092F\u093E\u0938 \u0915\u094B\u0923\u0924\u0947 \u091F\u0942\u0932 \u0935\u093E\u092A\u0930\u093E\u0932?", options: ["Canva AI", "GitHub Copilot", "Suno", "Kling"], answer: 1 },
    { q: "\u0938\u094D\u0924\u094D\u0930\u094B\u0924\u093E\u0902\u0938\u0939 (citation) \u0916\u093E\u0924\u094D\u0930\u0940\u0936\u0940\u0930 \u092E\u093E\u0939\u093F\u0924\u0940/\u0936\u094B\u0927 \u0939\u0935\u093E \u0905\u0938\u0932\u094D\u092F\u093E\u0938 \u0915\u094B\u0923\u0924\u0947 \u091F\u0942\u0932 \u0909\u092A\u092F\u0941\u0915\u094D\u0924 \u0906\u0939\u0947?", options: ["Perplexity", "Suno", "Midjourney", "Canva AI"], answer: 0 },
    { q: "\u091F\u0947\u0915\u094D\u0938\u094D\u091F/\u092B\u094B\u091F\u094B\u092A\u093E\u0938\u0942\u0928 \u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u0924\u092F\u093E\u0930 \u0915\u0930\u093E\u092F\u091A\u093E \u0905\u0938\u0932\u094D\u092F\u093E\u0938 \u0915\u094B\u0923\u0924\u0947 \u091F\u0942\u0932 \u0935\u093E\u092A\u0930\u093E\u0932?", options: ["Kling", "NotebookLM", "Copilot", "Gamma"], answer: 0 }
  ];
  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function generateRandomQuiz() {
    const chosen = shuffleArray(quizPool).slice(0, TOTAL_QUESTIONS);
    return chosen.map((item) => {
      const optionsWithIndex = item.options.map((opt, idx) => ({ opt, isCorrect: idx === item.answer }));
      const shuffledOptions = shuffleArray(optionsWithIndex);
      return {
        q: item.q,
        options: shuffledOptions.map((o) => o.opt),
        answer: shuffledOptions.findIndex((o) => o.isCorrect)
      };
    });
  }
  var activeQuiz = [];
  function getStudents() {
    try {
      return JSON.parse(localStorage.getItem("students")) || [];
    } catch (e) {
      return [];
    }
  }
  function saveStudents(list) {
    try {
      localStorage.setItem("students", JSON.stringify(list));
    } catch (e) {
    }
  }
  function setSession(mobile) {
    try {
      localStorage.setItem("session_mobile", mobile);
    } catch (e) {
    }
  }
  function clearSession() {
    try {
      localStorage.removeItem("session_mobile");
    } catch (e) {
    }
  }
  function getSessionMobile() {
    try {
      return localStorage.getItem("session_mobile");
    } catch (e) {
      return null;
    }
  }
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s2) => s2.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    document.getElementById("navLoginBtn").style.display = id === "screen-register" || id === "screen-login" ? "inline-block" : "none";
  }
  var selectedCategory = "";
  function selectCategory(btn) {
    document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedCategory = btn.getAttribute("data-value");
  }
  function registerStudent() {
    const name = document.getElementById("regName").value.trim();
    const district = document.getElementById("regDistrict").value;
    const mobile = document.getElementById("regMobile").value.trim();
    const password = document.getElementById("regPassword").value;
    const password2 = document.getElementById("regPassword2").value;
    const agree = document.getElementById("regAgree").checked;
    const errBox = document.getElementById("regError");
    if (!name) {
      errBox.textContent = "\u0915\u0943\u092A\u092F\u093E \u092A\u0942\u0930\u094D\u0923 \u0928\u093E\u0935 \u091F\u093E\u0915\u093E.";
      return;
    }
    if (!district) {
      errBox.textContent = "\u0915\u0943\u092A\u092F\u093E \u091C\u093F\u0932\u094D\u0939\u093E \u0928\u093F\u0935\u0921\u093E.";
      return;
    }
    if (!selectedCategory) {
      errBox.textContent = "\u0915\u0943\u092A\u092F\u093E Category \u0928\u093F\u0935\u0921\u093E.";
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      errBox.textContent = "\u0915\u0943\u092A\u092F\u093E \u0935\u0948\u0927 10 \u0905\u0902\u0915\u0940 \u092E\u094B\u092C\u093E\u0908\u0932 \u0928\u0902\u092C\u0930 \u091F\u093E\u0915\u093E.";
      return;
    }
    if (password.length < 6) {
      errBox.textContent = "\u092A\u093E\u0938\u0935\u0930\u094D\u0921 \u0915\u093F\u092E\u093E\u0928 6 \u0905\u0915\u094D\u0937\u0930\u0940 \u0905\u0938\u093E\u0935\u093E.";
      return;
    }
    if (password !== password2) {
      errBox.textContent = "\u0926\u094B\u0928\u094D\u0939\u0940 \u092A\u093E\u0938\u0935\u0930\u094D\u0921 \u091C\u0941\u0933\u0924 \u0928\u093E\u0939\u0940\u0924.";
      return;
    }
    if (!agree) {
      errBox.textContent = "\u092A\u0941\u0922\u0947 \u091C\u093E\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u0915\u0943\u092A\u092F\u093E \u0905\u091F\u0940\u0902\u0928\u093E \u0938\u0939\u092E\u0924\u0940 \u0926\u094D\u092F\u093E.";
      return;
    }
    const students = getStudents();
    if (students.some((s2) => s2.mobile === mobile)) {
      errBox.textContent = "\u0939\u093E \u092E\u094B\u092C\u093E\u0908\u0932 \u0928\u0902\u092C\u0930 \u0906\u0927\u0940\u091A \u0928\u094B\u0902\u0926\u0923\u0940\u0915\u0943\u0924 \u0906\u0939\u0947. \u0915\u0943\u092A\u092F\u093E \u0932\u0949\u0917\u093F\u0928 \u0915\u0930\u093E.";
      return;
    }
    errBox.textContent = "";
    const newStudent = {
      name,
      district,
      category: selectedCategory,
      mobile,
      password,
      videoWatched: false,
      quizScore: null,
      registeredAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    students.push(newStudent);
    saveStudents(students);
    setSession(mobile);
    currentStudent = newStudent;
    document.getElementById("videoWelcomeName").textContent = name;
    startVideoPlaylist();
    showScreen("screen-video");
  }
  function loginStudent() {
    const mobile = document.getElementById("loginMobile").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errBox = document.getElementById("loginError");
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      errBox.textContent = "\u0915\u0943\u092A\u092F\u093E \u0935\u0948\u0927 10 \u0905\u0902\u0915\u0940 \u092E\u094B\u092C\u093E\u0908\u0932 \u0928\u0902\u092C\u0930 \u091F\u093E\u0915\u093E.";
      return;
    }
    if (!password) {
      errBox.textContent = "\u0915\u0943\u092A\u092F\u093E \u092A\u093E\u0938\u0935\u0930\u094D\u0921 \u091F\u093E\u0915\u093E.";
      return;
    }
    const students = getStudents();
    const found = students.find((s2) => s2.mobile === mobile && s2.password === password);
    if (!found) {
      errBox.textContent = "\u092E\u094B\u092C\u093E\u0908\u0932 \u0928\u0902\u092C\u0930 \u0915\u093F\u0902\u0935\u093E \u092A\u093E\u0938\u0935\u0930\u094D\u0921 \u091A\u0941\u0915\u0940\u091A\u093E \u0906\u0939\u0947.";
      return;
    }
    errBox.textContent = "";
    setSession(mobile);
    currentStudent = found;
    resumeAfterLogin();
  }
  function logoutStudent() {
    clearSession();
    currentStudent = null;
    document.getElementById("loginMobile").value = "";
    document.getElementById("loginPassword").value = "";
    showScreen("screen-login");
  }
  function resumeAfterLogin() {
    document.getElementById("videoWelcomeName").textContent = currentStudent.name;
    if (currentStudent.quizScore !== null) {
      quizScore = currentStudent.quizScore;
      showResult();
    } else if (currentStudent.videoWatched) {
      goToQuiz();
    } else {
      startVideoPlaylist();
      showScreen("screen-video");
    }
  }
  window.addEventListener("DOMContentLoaded", () => {
    const savedMobile = getSessionMobile();
    if (savedMobile) {
      const students = getStudents();
      const found = students.find((s2) => s2.mobile === savedMobile);
      if (found) {
        currentStudent = found;
        resumeAfterLogin();
        return;
      }
    }
    showScreen("screen-register");
  });
  var videoPlaylist = [
    { id: "FngSB0Raiis", seconds: 100, title: "\u092D\u093E\u0917 1" }
    // { id: "दुसऱ्या_व्हिडिओचा_ID", seconds: 120, title: "भाग 2" },
    // { id: "तिसऱ्या_व्हिडिओचा_ID", seconds: 95,  title: "भाग 3" },
    // { id: "चौथ्या_व्हिडिओचा_ID",  seconds: 110, title: "भाग 4" },
    // { id: "पाचव्या_व्हिडिओचा_ID", seconds: 130, title: "भाग 5" },
  ];
  var currentVideoIndex = 0;
  var videoUnlockTimer = null;
  function loadVideo(index) {
    const video = videoPlaylist[index];
    const iframe = document.getElementById("ytPlayer");
    iframe.src = `https://www.youtube.com/embed/${video.id}?enablejsapi=1&autoplay=1&mute=1`;
    document.getElementById("videoProgress").textContent = `\u0935\u094D\u0939\u093F\u0921\u093F\u0913 ${index + 1} / ${videoPlaylist.length}${video.title ? " \u2014 " + video.title : ""}`;
  }
  function startVideoPlaylist() {
    currentVideoIndex = 0;
    document.getElementById("videoNextBtn").disabled = true;
    loadVideo(currentVideoIndex);
    runVideoTimer();
  }
  function runVideoTimer() {
    clearTimeout(videoUnlockTimer);
    const video = videoPlaylist[currentVideoIndex];
    document.getElementById("videoHint").textContent = `\u0938\u0927\u094D\u092F\u093E "${video.title || "\u0935\u094D\u0939\u093F\u0921\u093F\u0913 " + (currentVideoIndex + 1)}" \u091A\u093E\u0932\u0942 \u0906\u0939\u0947 \u2014 \u092A\u0942\u0930\u094D\u0923 \u091D\u093E\u0932\u094D\u092F\u093E\u0935\u0930 \u092A\u0941\u0922\u091A\u093E \u0906\u092A\u094B\u0906\u092A \u0938\u0941\u0930\u0942 \u0939\u094B\u0908\u0932.`;
    videoUnlockTimer = setTimeout(() => {
      if (currentVideoIndex < videoPlaylist.length - 1) {
        currentVideoIndex++;
        loadVideo(currentVideoIndex);
        runVideoTimer();
      } else {
        document.getElementById("videoNextBtn").disabled = false;
        document.getElementById("videoHint").textContent = "\u091B\u093E\u0928! \u0938\u0930\u094D\u0935 \u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u092A\u0942\u0930\u094D\u0923 \u091D\u093E\u0932\u0947, \u0906\u0924\u093E \u0924\u0941\u092E\u094D\u0939\u0940 \u092A\u0941\u0922\u0947 \u091C\u093E\u090A \u0936\u0915\u0924\u093E.";
      }
    }, video.seconds * 1e3);
  }
  function markVideoWatched() {
    clearTimeout(videoUnlockTimer);
    document.getElementById("videoNextBtn").disabled = false;
    document.getElementById("videoHint").textContent = "\u0938\u0930\u094D\u0935 \u0935\u094D\u0939\u093F\u0921\u093F\u0913 \u092A\u0942\u0930\u094D\u0923 \u092A\u093E\u0939\u093F\u0932\u0947 \u0905\u0938\u0947 \u0928\u094B\u0902\u0926\u0935\u0932\u0947 \u0917\u0947\u0932\u0947.";
  }
  function goToQuiz() {
    updateCurrentStudent({ videoWatched: true });
    activeQuiz = generateRandomQuiz();
    renderQuiz();
    showScreen("screen-quiz");
  }
  function renderQuiz() {
    const container = document.getElementById("quizContainer");
    container.innerHTML = "";
    activeQuiz.forEach((item, qIndex) => {
      const block = document.createElement("div");
      block.className = "q-block";
      const title = document.createElement("div");
      title.className = "q-title";
      title.textContent = `${qIndex + 1}. ${item.q}`;
      block.appendChild(title);
      item.options.forEach((opt, oIndex) => {
        const label = document.createElement("label");
        label.className = "q-option";
        label.innerHTML = `
        <input type="radio" name="q${qIndex}" value="${oIndex}">
        <span>${opt}</span>
      `;
        block.appendChild(label);
      });
      container.appendChild(block);
    });
  }
  function submitQuiz() {
    let score = 0;
    let unanswered = 0;
    activeQuiz.forEach((item, qIndex) => {
      const selected = document.querySelector(`input[name="q${qIndex}"]:checked`);
      if (!selected) {
        unanswered++;
        return;
      }
      if (parseInt(selected.value, 10) === item.answer) score++;
    });
    const errBox = document.getElementById("quizError");
    if (unanswered > 0) {
      errBox.textContent = `\u0915\u0943\u092A\u092F\u093E \u0938\u0930\u094D\u0935 ${TOTAL_QUESTIONS} \u092A\u094D\u0930\u0936\u094D\u0928\u093E\u0902\u091A\u0940 \u0909\u0924\u094D\u0924\u0930\u0947 \u0926\u094D\u092F\u093E. (${unanswered} \u092A\u094D\u0930\u0936\u094D\u0928 \u092C\u093E\u0915\u0940 \u0906\u0939\u0947\u0924)`;
      return;
    }
    errBox.textContent = "";
    quizScore = score;
    updateCurrentStudent({ quizScore: score });
    showResult();
  }
  function retryQuiz() {
    updateCurrentStudent({ quizScore: null });
    activeQuiz = generateRandomQuiz();
    showScreen("screen-quiz");
    renderQuiz();
  }
  function updateCurrentStudent(changes) {
    if (!currentStudent) return;
    Object.assign(currentStudent, changes);
    const students = getStudents();
    const idx = students.findIndex((s2) => s2.mobile === currentStudent.mobile);
    if (idx !== -1) {
      students[idx] = currentStudent;
      saveStudents(students);
    }
  }
  function showResult() {
    document.getElementById("resultScore").textContent = `\u0924\u0941\u092E\u094D\u0939\u093E\u0932\u093E ${TOTAL_QUESTIONS} \u092A\u0948\u0915\u0940 ${quizScore} \u0917\u0941\u0923 \u092E\u093F\u0933\u093E\u0932\u0947.`;
    const passBlock = document.getElementById("resultPassBlock");
    const failBlock = document.getElementById("resultFailBlock");
    if (quizScore >= PASS_MARKS) {
      document.getElementById("resultTitle").textContent = "\u0905\u092D\u093F\u0928\u0902\u0926\u0928! \u0924\u0941\u092E\u094D\u0939\u0940 \u0909\u0924\u094D\u0924\u0940\u0930\u094D\u0923 \u091D\u093E\u0932\u093E\u0924 \u{1F389}";
      passBlock.style.display = "block";
      failBlock.style.display = "none";
    } else {
      document.getElementById("resultTitle").textContent = "\u0925\u094B\u0921\u0915\u094D\u092F\u093E\u0924 \u0930\u093E\u0939\u093F\u0932\u0947!";
      passBlock.style.display = "none";
      failBlock.style.display = "block";
    }
    showScreen("screen-result");
  }
  async function generateCertificate() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const cx = pageWidth / 2;
    const NAVY = [22, 34, 74];
    const NAVY2 = [40, 55, 105];
    const GOLD = [196, 148, 60];
    const GOLD2 = [224, 178, 96];
    const GREY = [95, 100, 115];
    const CREAM = [252, 250, 245];
    const today = /* @__PURE__ */ new Date();
    const dateStr = today.toLocaleDateString("en-GB");
    const certId = "AIR-" + (currentStudent.mobile || "0000000000").slice(-6) + "-" + today.getFullYear() + String(today.getMonth() + 1).padStart(2, "0") + String(today.getDate()).padStart(2, "0");
    doc.setFillColor(...CREAM);
    doc.rect(0, 0, pageWidth, pageHeight, "F");
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(2.2);
    doc.rect(7, 7, pageWidth - 14, pageHeight - 14);
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.6);
    doc.rect(11, 11, pageWidth - 22, pageHeight - 22);
    doc.setDrawColor(...GOLD2);
    doc.setLineWidth(0.3);
    doc.rect(14, 14, pageWidth - 28, pageHeight - 28);
    const cornerSize = 12;
    [[14, 14], [pageWidth - 14, 14], [14, pageHeight - 14], [pageWidth - 14, pageHeight - 14]].forEach(([x, y]) => {
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(1);
      doc.line(x, y, x + (x < cx ? cornerSize : -cornerSize), y);
      doc.line(x, y, x, y + (y < pageHeight / 2 ? cornerSize : -cornerSize));
    });
    const badgeY = 30;
    doc.setFillColor(...NAVY);
    doc.circle(cx, badgeY, 9, "F");
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.8);
    doc.circle(cx, badgeY, 9);
    doc.circle(cx, badgeY, 11.5);
    doc.setFont("times", "bolditalic");
    doc.setFontSize(11);
    doc.setTextColor(...GOLD2);
    doc.text("AI", cx, badgeY + 3, { align: "center" });
    doc.setFont("times", "bold");
    doc.setFontSize(30);
    doc.setTextColor(...NAVY);
    doc.text("CERTIFICATE", cx, 55, { align: "center" });
    doc.setFont("times", "italic");
    doc.setFontSize(13);
    doc.setTextColor(...GOLD);
    doc.text("O F   A P P R E C I A T I O N", cx, 63, { align: "center" });
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(cx - 38, 68, cx - 6, 68);
    doc.line(cx + 6, 68, cx + 38, 68);
    doc.setFillColor(...GOLD);
    doc.triangle(cx - 2, 68, cx + 2, 68, cx, 65.5, "F");
    doc.triangle(cx - 2, 68, cx + 2, 68, cx, 70.5, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12.5);
    doc.setTextColor(...GREY);
    doc.text("This certificate is proudly presented to", cx, 82, { align: "center" });
    doc.setFont("times", "bolditalic");
    doc.setFontSize(27);
    doc.setTextColor(...NAVY2);
    const studentName = currentStudent.name || "Student Name";
    doc.text(studentName, cx, 98, { align: "center" });
    const nameWidth = doc.getTextWidth(studentName);
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.6);
    doc.line(cx - nameWidth / 2 - 6, 102, cx + nameWidth / 2 + 6, 102);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12.5);
    doc.setTextColor(...GREY);
    doc.text("for successfully completing the online masterclass on", cx, 112, { align: "center" });
    doc.setFont("times", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...GOLD);
    doc.text('"How to Use AI Tools"', cx, 122, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11.5);
    doc.setTextColor(...GREY);
    doc.text(
      `as part of the "AI Ready Maharashtra" campaign, scoring ${quizScore} out of ${TOTAL_QUESTIONS} in the assessment.`,
      cx,
      130,
      { align: "center" }
    );
    const infoY = 148;
    doc.setDrawColor(...GOLD2);
    doc.setLineWidth(0.3);
    doc.line(cx - 90, infoY, cx + 90, infoY);
    doc.setFontSize(9.5);
    doc.setTextColor(...GREY);
    doc.setFont("helvetica", "normal");
    doc.text(`District: ${currentStudent.district || "-"}`, cx - 90, infoY + 7, { align: "left" });
    doc.text(`Category: ${currentStudent.category || "-"}`, cx, infoY + 7, { align: "center" });
    doc.text(`Certificate ID: ${certId}`, cx + 90, infoY + 7, { align: "right" });
    const sigY = 178;
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.4);
    doc.line(cx - 85, sigY, cx - 35, sigY);
    doc.setFontSize(10);
    doc.setTextColor(...NAVY);
    doc.setFont("helvetica", "bold");
    doc.text("Program Coordinator", cx - 60, sigY + 6, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...GREY);
    doc.text("AI Ready Maharashtra", cx - 60, sigY + 11, { align: "center" });
    doc.line(cx + 35, sigY, cx + 85, sigY);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...NAVY);
    doc.text("Date of Issue", cx + 60, sigY + 6, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...GREY);
    doc.text(dateStr, cx + 60, sigY + 11, { align: "center" });
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.7);
    doc.circle(cx, sigY - 3, 10);
    doc.setLineWidth(0.3);
    doc.circle(cx, sigY - 3, 7.5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...GOLD);
    doc.text("AI READY", cx, sigY - 4, { align: "center" });
    doc.setFontSize(5.5);
    doc.text("VERIFIED", cx, sigY - 1, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(150, 150, 150);
    doc.text(
      "This is a digitally generated certificate and does not require a physical signature.",
      cx,
      pageHeight - 16,
      { align: "center" }
    );
    const fileName = `Certificate_${(currentStudent.name || "student").replace(/\s+/g, "_")}.pdf`;
    if (Capacitor.isNativePlatform()) {
      try {
        showCertStatus("Certificate \u0924\u092F\u093E\u0930 \u0915\u0930\u0924 \u0906\u0939\u0947...");
        const base64Data = doc.output("datauristring").split(",")[1];
        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache
        });
        const fileInfo = await Filesystem.getUri({
          path: fileName,
          directory: Directory.Cache
        });
        await Share.share({
          title: "AI Ready Certificate",
          text: `${currentStudent.name} \u092F\u093E\u0902\u091A\u0947 AI Tools Certificate`,
          url: fileInfo.uri,
          dialogTitle: "Certificate \u0938\u0947\u0935\u094D\u0939 \u0915\u093F\u0902\u0935\u093E \u0936\u0947\u0905\u0930 \u0915\u0930\u093E"
        });
        showCertStatus("");
      } catch (err) {
        console.error("Certificate save/share error:", err);
        showCertStatus("Certificate \u0938\u0947\u0935\u094D\u0939 \u0915\u0930\u0924\u093E\u0928\u093E \u0905\u0921\u091A\u0923 \u0906\u0932\u0940. \u0915\u0943\u092A\u092F\u093E \u092A\u0941\u0928\u094D\u0939\u093E \u092A\u094D\u0930\u092F\u0924\u094D\u0928 \u0915\u0930\u093E.", true);
      }
    } else {
      doc.save(fileName);
    }
  }
  function showCertStatus(message, isError) {
    let el = document.getElementById("certStatus");
    if (!el) {
      el = document.createElement("p");
      el.id = "certStatus";
      el.className = "hint";
      document.getElementById("resultPassBlock").appendChild(el);
    }
    el.textContent = message || "";
    el.style.display = message ? "block" : "none";
    if (isError) {
      el.style.color = "#ff6b6b";
      el.style.background = "rgba(255,107,107,0.08)";
      el.style.borderColor = "rgba(255,107,107,0.3)";
    } else {
      el.style.color = "";
      el.style.background = "";
      el.style.borderColor = "";
    }
  }
  window.showScreen = showScreen;
  window.selectCategory = selectCategory;
  window.registerStudent = registerStudent;
  window.loginStudent = loginStudent;
  window.logoutStudent = logoutStudent;
  window.markVideoWatched = markVideoWatched;
  window.goToQuiz = goToQuiz;
  window.submitQuiz = submitQuiz;
  window.retryQuiz = retryQuiz;
  window.generateCertificate = generateCertificate;
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
