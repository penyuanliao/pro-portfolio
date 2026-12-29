import  { type GtmSupport, useGtm } from "@gtm-support/vue-gtm";

export interface TrackEventParams {
  event: string;
  category?: string;
  action?: string;
  label?: string;
  value?: any;
  [key: string]: any;
}

class GtmManager {
  private static instance: GtmManager;
  private gtm: GtmSupport | undefined = undefined;
  protected debug: boolean = false;
  protected requiredOptions: Record<string, string> = {};


  private constructor() {
    this.gtm = useGtm();
    this.debug = import.meta.env.DEV;
  }

  public static getInstance(): GtmManager {
    if (!GtmManager.instance) {
      GtmManager.instance = new GtmManager();
    }
    return GtmManager.instance;
  }

  /**
   * 設定 GTM 實例 (需在 main.ts 初始化後呼叫)
   * @param gtm
   */
  public setGtm(gtm: GtmSupport) {
    this.gtm = gtm;
  }
  /**
   * 這邊可以設定固定每個訊息都會有的資訊
   * @param params
   */
  public setRequired(params: Record<string, string>) {
    this.requiredOptions = {
      ...this.requiredOptions,
      ...params
    };
  }
  /**
   * 取得設定資訊
   */
  public getRequired() {
    return this.requiredOptions;
  }
  /**
   * 發送自訂事件
   * @param params
   */
  public trackEvent(params: TrackEventParams) {
    const eventParams = {
      ...this.requiredOptions,
      ...params
    };
    if (this.gtm) {
      console.log('-------->', eventParams)
      this.gtm.trackEvent(eventParams);
    } else if (this.debug) {
      console.info(`[GtmManager]: ${ JSON.stringify(eventParams, null, '\t') }`);
    } else {
      console.warn("[GtmManager] GTM instance is not initialized.");
      this.gtm = useGtm();
    }
  }
}

export const gtmManager = GtmManager.getInstance();