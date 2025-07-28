import type { Camera, Mesh } from "three";
import {  Vector3 } from "three";
import { LifeCycle } from "./LifeCycle";
import { GameUtils } from "./GameUtils";


export class CameraManager extends LifeCycle {
    
    private _camera :  Camera
    private _followTarget? : Mesh
    private _isFollow : boolean = false;
    private _isLookAt : boolean = false;
    private _followOffset : Vector3;
    private _lookOffset : Vector3;

    //private _clock  :Clock;

    constructor(camera : Camera){
        super();
        this._camera = camera
        this._followOffset = new Vector3(0,0,0);
        this._lookOffset =  new Vector3(0,0,0);
        //this._clock = new Clock();
    }


    override update() : void{
        if(this._isFollow && this._followTarget != undefined){
            this.following();
        }
    }

    public set followTarget(target:Mesh){
        this._followTarget = target
    }

    public set followOffset(offset : Vector3){
        this._followOffset = offset;
    }

    public set lookOffset(offset :  Vector3){
        this._lookOffset = offset;
    }

    public set isLookAt(isLookAt : boolean){
        this._isLookAt = isLookAt;
    }

    public following(){
        const followPosition = this._followTarget!.position;
        const cameraPosition = this._camera.position;
        
        cameraPosition.x =  followPosition.x + this._followOffset.x;
        cameraPosition.y =  followPosition.y + this._followOffset.y;
        cameraPosition.z  = followPosition.z + this._followOffset.z;

        if(this._isLookAt){
            const lookPosition = this._followTarget!.position.clone();
            lookPosition.x += this._lookOffset.x;
            this._camera.lookAt(lookPosition);
        }

        console.log("time : " + GameUtils.deltaTime);
    }
    
    

}