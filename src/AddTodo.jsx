import React from 'react'

const AddTodo = () => {
  return (
    <div>
        <div className="container">
            <div className="row">
                <div className="col-6">
                    <input type="text" />
                </div>
                <div className="col-4">
                    <input type="date" />
                </div>
                <div className="col-2">
                    <button>add</button>
                </div>
            </div>
        </div>
    </div>
  )
}

export default AddTodo